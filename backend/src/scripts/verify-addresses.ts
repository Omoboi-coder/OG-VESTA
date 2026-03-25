import { privateKeyToAccount } from "viem/accounts";
import { createPublicClient, http } from "viem";
import { baseSepolia } from "viem/chains";
import { toMetaMaskSmartAccount, Implementation } from "@metamask/smart-accounts-kit";
import dotenv from "dotenv";

dotenv.config();

async function verify() {
  const eoaAddress = "0x6223E0ac6b6482058A18Faa5Ccdfe8F3EBe9AD0f";
  const expectedSA = "0xd100E4ac8F63553ca64cb2A6821dB87eC945bC70";

  console.log(`EOA: ${eoaAddress}`);
  console.log(`Expected SA: ${expectedSA}`);

  const publicClient = createPublicClient({
    chain: baseSepolia,
    transport: http(),
  });

  // We use a dummy private key but override the address to match the user's EOA
  // This is just to satisfy the toolkit's requirement for a 'signer' object
  // that looks like a viem account.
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

  console.log(`Calculated SA: ${sa.address}`);
  
  if (sa.address.toLowerCase() === expectedSA.toLowerCase()) {
    console.log("✅ Match!");
  } else {
    console.log("❌ Mismatch!");
  }
}

verify();
