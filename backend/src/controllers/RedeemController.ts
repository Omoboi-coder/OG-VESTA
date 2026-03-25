import { type Request, type Response } from "express";
import { UniswapService } from "../services/UniswapService";
import { SwapService, UNIVERSAL_ROUTER_ADDRESSES } from "../services/SwapService";
import { AgentService } from "../services/AgentService";
import { type Address, parseUnits, encodeFunctionData, parseAbi, createPublicClient, http } from "viem";
import { baseSepolia, celoSepolia } from "viem/chains";

const uniswapService = new UniswapService();
const swapService = new SwapService();
const agentService = new AgentService();

// Create a public client for decimal lookups
const publicClients = {
  baseSepolia: createPublicClient({ chain: baseSepolia, transport: http() }),
  celoSepolia: createPublicClient({ chain: celoSepolia, transport: http() }),
};

const ERC20_ABI = parseAbi([
  "function deposit() payable",
  "function approve(address spender, uint256 amount) returns (bool)",
  "function decimals() view returns (uint8)"
]);

const PERMIT2_ABI = parseAbi([
  "function approve(address token, address spender, uint160 amount, uint48 expiration)"
]);

const PERMIT2_ADDRESS = "0x000000000022D473030F116dDEE9F6B43aC78BA3" as Address;

const TOKEN_MAPPING: Record<string, Record<string, Address>> = {
  baseSepolia: {
    WETH: "0x4200000000000000000000000000000000000006",
    ETH: "0x4200000000000000000000000000000000000006",
    USDC: "0x036CbD53842c5426634e7929541eC2318f3dCF7e",
    USDT: "0x5608759080A18228C6767512b4b455648879B51E", // Mock USDT on Base Sepolia
  },
  base: {
    WETH: "0x4200000000000000000000000000000000000006",
    ETH: "0x4200000000000000000000000000000000000006",
    USDC: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913",
  },
  celo: {
    WETH: "0x471EcE3750Da237f93B8E33EcC305983348713B2",
    ETH: "0x471EcE3750Da237f93B8E33EcC305983348713B2",
    USDC: "0x765DE816845861e75A25fCA122bb6898B8B1282a",
  },
  celoSepolia: {
    WETH: "0x471EcE3750Da237f93B8E33EcC305983348713B2",
    ETH: "0x471EcE3750Da237f93B8E33EcC305983348713B2",
    USDC: "0x6289624022AF351f9d07340c79567c60322c148B",
  }
};

function resolveTokenAddress(chain: string, token: string): Address {
  if (token.startsWith("0x")) {
    return token as Address;
  }
  
  const chainTokens = TOKEN_MAPPING[chain];
  if (!chainTokens) {
    throw new Error(`Chain ${chain} not supported for symbol resolution`);
  }

  const address = chainTokens[token.toUpperCase()];
  if (!address) {
    throw new Error(`Token symbol ${token} not found for chain ${chain}. Please provide hex address.`);
  }

  return address;
}

export const redeemSwap = async (req: Request, res: Response) => {
  const { 
    chain, 
    tokenIn: rawTokenIn, 
    tokenOut: rawTokenOut, 
    amountIn, 
    fee, 
    delegation, 
    delegator,
    userEOA
  } = req.body;

  if (!chain || !rawTokenIn || !rawTokenOut || !amountIn || !delegation || !delegator) {
    return res.status(400).json({ error: "Missing required body parameters" });
  }

  const allowedTestnets = ["baseSepolia", "celoSepolia"];
  if (!allowedTestnets.includes(chain as string)) {
    return res.status(403).json({ 
        success: false, 
        error: `Action Forbidden: Environment locked to TESTNETS ONLY.` 
    });
  }

  try {
    console.log(`\n📥 [RedeemController] New swap request received for ${chain}`);
    
    const tokenIn = resolveTokenAddress(chain, rawTokenIn);
    const tokenOut = resolveTokenAddress(chain, rawTokenOut);
    
    // Auto-detect decimals from the contract
    const publicClient = publicClients[chain as keyof typeof publicClients];
    console.log(`🔍 Fetching decimals for ${rawTokenIn}...`);
    const decimalsIn = await publicClient.readContract({
      address: tokenIn,
      abi: ERC20_ABI,
      functionName: "decimals"
    });

    console.log(`✅ Decimals for ${rawTokenIn}: ${decimalsIn}`);

    const amountInBigInt = parseUnits(amountIn as string, Number(decimalsIn));
    
    // 1. Get quote
    console.log("📈 Fetching Uniswap quote...");
    const quote = await uniswapService.getQuote({
      chain: (chain as "base" | "celo" | "baseSepolia" | "celoSepolia"),
      tokenIn: tokenIn as Address,
      tokenOut: tokenOut as Address,
      amountIn: amountInBigInt,
      fee: fee ? Number(fee) : 3000,
    });

    console.log(`✅ Quote received: Expected ${quote.amountOut} output tokens`);

    const amountOutMinimum = 0n; 

    // 2. Generate calldata
    const executionCallData = await swapService.getSwapCallData({
      tokenIn: tokenIn as Address,
      tokenOut: tokenOut as Address,
      fee: fee ? Number(fee) : 3000,
      recipient: delegator as Address,
      amountIn: amountInBigInt,
      amountOutMinimum,
    });

    // 3. Prepare execution batch
    const routerAddress = UNIVERSAL_ROUTER_ADDRESSES[chain as "base" | "celo" | "baseSepolia" | "celoSepolia"];
    const executions: any[] = [];

    // ONLY wrap if the user specifically provided "ETH" as the input token symbol.
    const isNativeEthSwap = rawTokenIn.toUpperCase() === "ETH";
    const wethAddress = "0x4200000000000000000000000000000000000006" as Address;

    if (isNativeEthSwap) {
      console.log("📦 Detected Native ETH swap. Adding Wrap (Deposit) step...");
      executions.push({
        target: wethAddress,
        value: amountInBigInt,
        callData: encodeFunctionData({
          abi: ERC20_ABI,
          functionName: "deposit"
        })
      });
    }

    // Check Permit2 allowance for the token
    const permit2Allowance = await publicClient.readContract({
      address: tokenIn,
      abi: parseAbi(["function allowance(address,address) view returns (uint256)"]),
      functionName: "allowance",
      args: [delegator as Address, PERMIT2_ADDRESS]
    });

    if (permit2Allowance < amountInBigInt) {
        console.log("🔓 Adding Permit2 approval step...");
        executions.push({
            target: tokenIn as Address,
            value: 0n,
            callData: encodeFunctionData({
                abi: ERC20_ABI,
                functionName: "approve",
                args: [PERMIT2_ADDRESS, (2n ** 256n) - 1n]
            })
        });
    }

    // Check Universal Router allowance in Permit2
    const routerAllowance = await publicClient.readContract({
        address: PERMIT2_ADDRESS,
        abi: parseAbi(["function allowance(address,address,address) view returns (uint160,uint48,uint48)"]),
        functionName: "allowance",
        args: [delegator as Address, tokenIn as Address, routerAddress]
    });

    if (routerAllowance[0] < amountInBigInt) {
        console.log("🔓 Adding Universal Router Permit2 approval step...");
        executions.push({
            target: PERMIT2_ADDRESS,
            value: 0n,
            callData: encodeFunctionData({
                abi: PERMIT2_ABI,
                functionName: "approve",
                args: [
                    tokenIn as Address,
                    routerAddress,
                    (2n ** 160n) - 1n,
                    281474976710655
                ]
            })
        });
    }

    executions.push({
      target: routerAddress,
      value: 0n,
      callData: executionCallData,
    });

    const formattedDelegation = {
      ...delegation,
      salt: BigInt(delegation.salt),
      caveats: delegation.caveats.map((c: any) => ({
        enforcer: c.enforcer as Address,
        terms: c.terms as `0x${string}`,
        args: (c.args || "0x") as `0x${string}`,
      })),
    };

    const result = await agentService.redeemDelegation({
      chain: (chain as "base" | "celo" | "baseSepolia" | "celoSepolia"),
      delegations: [formattedDelegation],
      executions,
      userEOA,
    });

    console.log(`✅ [RedeemController] Swap execution successful: ${result.transactionHash}`);

    res.json({
      success: true,
      transactionHash: result.transactionHash,
      quote: {
        expectedAmountOut: quote.amountOut.toString(),
        amountOutMinimum: amountOutMinimum.toString(),
      }
    });
  } catch (error: any) {
    console.error("Redeem swap failed:", error);
    res.status(500).json({ success: false, error: error.message });
  }
};
