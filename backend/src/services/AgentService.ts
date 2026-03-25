import { createWalletClient, http, type Address, createPublicClient } from "viem";
import { privateKeyToAccount } from "viem/accounts";
import { base, celo, baseSepolia, celoSepolia } from "viem/chains";
import { DelegationManager } from "@metamask/smart-accounts-kit/contracts";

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
