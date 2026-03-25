import { createPublicClient, http, formatEther } from "viem";
import { baseSepolia } from "viem/chains";
import { privateKeyToAccount } from "viem/accounts";
import { toMetaMaskSmartAccount, Implementation } from "@metamask/smart-accounts-kit";
import dotenv from "dotenv";

dotenv.config();

async function checkAgentStatus() {
  const agentPK = process.env.AGENT_PRIVATE_KEY as `0x${string}`;
  const agentEOA = privateKeyToAccount(agentPK);
  
  const publicClient = createPublicClient({
    chain: baseSepolia,
    transport: http(),
  });

  const agentSA = await toMetaMaskSmartAccount({
    client: publicClient as any,
    implementation: Implementation.Hybrid,
    signer: { account: agentEOA as any },
    deployParams: [agentEOA.address, [], [], []],
    deploySalt: "0x0000000000000000000000000000000000000000000000000000000000000000",
  });

  const balance = await publicClient.getBalance({ address: agentSA.address });
  const code = await publicClient.getBytecode({ address: agentSA.address });

  console.log(`Agent Smart Account: ${agentSA.address}`);
  console.log(`Agent EOA:           ${agentEOA.address}`);
  console.log(`Balance:             ${formatEther(balance)} ETH`);
  console.log(`Deployed:            ${code ? "Yes" : "No"}`);
}

checkAgentStatus();
