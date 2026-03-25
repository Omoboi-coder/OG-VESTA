import { createPublicClient, http, encodeFunctionData, parseAbi } from "viem";
import { baseSepolia } from "viem/chains";
import { Implementation, toMetaMaskSmartAccount } from "@metamask/smart-accounts-kit";
import { privateKeyToAccount } from "viem/accounts";

async function getDeployData() {
  const eoaAddress = "0x6223E0ac6b6482058A18Faa5Ccdfe8F3EBe9AD0f";
  
  const publicClient = createPublicClient({
    chain: baseSepolia,
    transport: http(),
  });

  // Dummy account to get the SA object
  const dummyPK = "0x0000000000000000000000000000000000000000000000000000000000000001";
  const mockAccount = privateKeyToAccount(dummyPK);
  mockAccount.address = eoaAddress as `0x${string}`;

  const sa = await toMetaMaskSmartAccount({
    client: publicClient as any,
    implementation: Implementation.Hybrid,
    signer: { account: mockAccount as any },
    deployParams: [eoaAddress as `0x${string}`, [], [], []],
    deploySalt: "0x0000000000000000000000000000000000000000000000000000000000000000",
  });

  const { factory, factoryData } = await sa.getFactoryArgs();
  
  console.log("\n--- DEPLOYMENT TRANSACTION DETAILS ---");
  console.log(`To (Factory): ${factory}`);
  console.log(`Data:         ${factoryData}`);
  console.log(`Value:        0 ETH`);
  console.log("--------------------------------------\n");
  console.log("INSTRUCTIONS:");
  console.log("1. Open MetaMask and switch to Base Sepolia.");
  console.log("2. Click 'Send'.");
  console.log(`3. Paste the Factory address: ${factory}`);
  console.log("4. Click 'Hex' or 'Advanced' to paste the Data above.");
  console.log("5. Send the transaction from your EOA (0x6223...).");
  console.log("6. Once confirmed, your Smart Account (0xd100...) will be active!");
}

getDeployData();
