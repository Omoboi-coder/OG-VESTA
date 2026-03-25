import { createPublicClient, http, type Address } from "viem";
import { baseSepolia } from "viem/chains";
import { Implementation, toMetaMaskSmartAccount } from "@metamask/smart-accounts-kit";
import { privateKeyToAccount } from "viem/accounts";
import dotenv from "dotenv";

dotenv.config();

async function getActivationTx() {
  const eoaAddress = "0x6223E0ac6b6482058A18Faa5Ccdfe8F3EBe9AD0f";
  
  const publicClient = createPublicClient({
    chain: baseSepolia,
    transport: http(),
  });

  // Dummy account to get the SA object
  const dummyPK = "0x0000000000000000000000000000000000000000000000000000000000000001";
  const mockAccount = privateKeyToAccount(dummyPK);
  mockAccount.address = eoaAddress as `0x${string}`;

  try {
    const sa = await toMetaMaskSmartAccount({
      client: publicClient as any,
      implementation: Implementation.Hybrid,
      signer: { account: mockAccount as any },
      deployParams: [eoaAddress as `0x${string}`, [], [], []],
      deploySalt: "0x0000000000000000000000000000000000000000000000000000000000000000",
    });

    const { factory, factoryData } = await sa.getFactoryArgs();
    
    console.log("\n==============================================");
    console.log("   SMART ACCOUNT ACTIVATION (DEPLOYMENT)");
    console.log("==============================================\n");
    console.log(`EOA Owner:     ${eoaAddress}`);
    console.log(`Smart Account: ${sa.address}`);
    console.log(`Factory:       ${factory}`);
    
    console.log("\nINSTRUCTIONS:");
    console.log("1. Open MetaMask and switch to Base Sepolia.");
    console.log("2. Click 'Send'.");
    console.log(`3. Paste the Factory address: ${factory}`);
    console.log("4. Click 'Hex' or 'Advanced' to paste the Data below.");
    console.log("\n--- DEPLOYMENT DATA ---");
    console.log(factoryData);
    console.log("-----------------------\n");
    console.log("5. Send the transaction from your EOA.");
    console.log("6. Once confirmed, your Smart Account will be active!");
    console.log("\n==============================================");
  } catch (error: any) {
    console.error("Error generating activation transaction:", error.message);
  }
}

getActivationTx();
