import { createPublicClient, http, formatEther } from "viem";
import { baseSepolia } from "viem/chains";

async function checkStatus() {
  const saAddress = "0xd100E4ac8F63553ca64cb2A6821dB87eC945bC70";
  const publicClient = createPublicClient({
    chain: baseSepolia,
    transport: http(),
  });

  const balance = await publicClient.getBalance({ address: saAddress as `0x${string}` });
  const code = await publicClient.getBytecode({ address: saAddress as `0x${string}` });

  console.log(`Smart Account: ${saAddress}`);
  console.log(`Balance:       ${formatEther(balance)} ETH`);
  console.log(`Deployed:      ${code ? "Yes" : "No"}`);
  
  const weth = "0x4200000000000000000000000000000000000006";
  const wethBalance = await publicClient.readContract({
    address: weth,
    abi: [{ inputs: [{ name: "account", type: "address" }], name: "balanceOf", outputs: [{ name: "", type: "uint256" }], stateMutability: "view", type: "function" }],
    functionName: "balanceOf",
    args: [saAddress as `0x${string}`]
  });
  console.log(`WETH Balance:  ${formatEther(wethBalance as bigint)} WETH`);
}

checkStatus();
