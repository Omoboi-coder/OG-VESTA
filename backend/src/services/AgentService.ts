import { createWalletClient, http, type Address, createPublicClient } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { base, celo, baseSepolia, celoSepolia } from "viem/chains";
import { DelegationManager } from "@metamask/smart-accounts-kit/contracts";
import { toMetaMaskSmartAccount, Implementation } from "@metamask/smart-accounts-kit";

export const DELEGATION_MANAGER_ADDRESS = "0x000000000022D473030F116dDEE9F6B43aC78BA3" as Address;

export class AgentService {
  private agentAccount: any;
  private clients: Record<string, any>;
  private publicClients: Record<string, any>;

  constructor() {
    const privateKey = process.env.AGENT_PRIVATE_KEY as `0x${string}`;
    if (!privateKey) {
      throw new Error("AGENT_PRIVATE_KEY not found in environment variables");
    }

    this.agentAccount = privateKeyToAccount(privateKey);

    this.publicClients = {
      base: createPublicClient({ chain: base, transport: http() }),
      celo: createPublicClient({ chain: celo, transport: http() }),
      baseSepolia: createPublicClient({ chain: baseSepolia, transport: http() }),
      celoSepolia: createPublicClient({ chain: celoSepolia, transport: http() }),
    };

    this.clients = {
      base: createWalletClient({
        account: this.agentAccount,
        chain: base,
        transport: http(),
      }),
      celo: createWalletClient({
        account: this.agentAccount,
        chain: celo,
        transport: http(),
      }),
      baseSepolia: createWalletClient({
        account: this.agentAccount,
        chain: baseSepolia,
        transport: http(),
      }),
      celoSepolia: createWalletClient({
        account: this.agentAccount,
        chain: celoSepolia,
        transport: http(),
      }),
    };
  }

  getAgentAddress(): Address {
    return this.agentAccount.address;
  }

  async redeemDelegation(params: {
    chain: "base" | "celo" | "baseSepolia" | "celoSepolia";
    delegations: any[];
    executions: any[];
    userEOA?: Address; 
  }) {
    const { chain, delegations, executions, userEOA } = params;
    const walletClient = this.clients[chain];
    const publicClient = this.publicClients[chain];

    const mode = "0x0100000000000000000000000000000000000000000000000000000000000000" as any;

    try {
      // 1. Check if accounts are deployed
      const delegatorAddress = delegations[0].delegator;
      const delegateAddress = delegations[0].delegate;

      const [delegatorCode, delegateCode] = await Promise.all([
        publicClient.getBytecode({ address: delegatorAddress }),
        publicClient.getBytecode({ address: delegateAddress }),
      ]);

      // 2. If delegate (Agent SA) is not deployed, it won't be able to redeem.
      // We must deploy it first.
      if (!delegateCode) {
        console.log("🚀 [AgentService] Agent SA not deployed. Activating...");
        const agentSA = await toMetaMaskSmartAccount({
          client: publicClient as any,
          implementation: Implementation.Hybrid,
          signer: { account: this.agentAccount as any },
          deployParams: [this.agentAccount.address, [], [], []],
          deploySalt: "0x0000000000000000000000000000000000000000000000000000000000000000",
        });
        const { factory, factoryData } = await agentSA.getFactoryArgs();
        const hash = await walletClient.sendTransaction({
            to: factory,
            data: factoryData,
            value: 0n,
            account: this.agentAccount
        });
        console.log(`✅ [AgentService] Agent SA Activated: ${hash}`);
        await publicClient.waitForTransactionReceipt({ hash });
      }

      // 3. If delegator (User SA) is not deployed, verify signature will fail.
      // The toolkit allows counterfactual redemption IF the account is deployed in the SAME transaction,
      // but simpler to just deploy it now if we have the EOA.
      if (!delegatorCode && userEOA) {
        console.log("🚀 [AgentService] User SA not deployed. Activating...");
        // Use a mock account because we only need it to get the deploy transaction
        const mockAccount = privateKeyToAccount("0x0000000000000000000000000000000000000000000000000000000000000001");
        mockAccount.address = userEOA;

        const userSA = await toMetaMaskSmartAccount({
          client: publicClient as any,
          implementation: Implementation.Hybrid,
          signer: { account: mockAccount as any },
          deployParams: [userEOA, [], [], []],
          deploySalt: "0x0000000000000000000000000000000000000000000000000000000000000000",
        });
        const { factory, factoryData } = await userSA.getFactoryArgs();
        const hash = await walletClient.sendTransaction({
            to: factory,
            data: factoryData,
            value: 0n,
            account: this.agentAccount
        });
        console.log(`✅ [AgentService] User SA Activated: ${hash}`);
        await publicClient.waitForTransactionReceipt({ hash });
      }

      console.log("Simulating redeem transaction...");
      
      await DelegationManager.simulate.redeemDelegations({
        client: walletClient as any,
        delegationManagerAddress: DELEGATION_MANAGER_ADDRESS,
        delegations: [delegations],
        modes: [mode],
        executions: [executions],
      });

      console.log("Simulation successful. Broadcasting...");
      const hash = await DelegationManager.execute.redeemDelegations({
        client: walletClient as any,
        delegationManagerAddress: DELEGATION_MANAGER_ADDRESS,
        delegations: [delegations],
        modes: [mode],
        executions: [executions],
      });

      return {
        success: true,
        transactionHash: hash,
      };
    } catch (error: any) {
      let revertReason = error.shortMessage || error.message;
      if (typeof error.walk === "function") {
        const revertError = error.walk((e: any) => e.name === "ContractFunctionRevertedError");
        if (revertError) {
          revertReason = revertError.data?.errorName || revertError.reason || revertError.shortMessage || revertReason;
        }
      }

      if (revertReason.includes("0x155ff427")) {
        revertReason = "ExecutionFailed() - A contract call inside your execution batch reverted on-chain.";
      }

      console.error(`\n❌ On-Chain Revert on ${chain}:`, revertReason);
      throw new Error(`Execution Reverted: ${revertReason}`);
    }
  }

}
