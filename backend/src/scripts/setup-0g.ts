import { createZGComputeNetworkBroker } from "@0glabs/0g-serving-broker";
import { ethers } from "ethers";
import dotenv from "dotenv";
import path from "path";

dotenv.config({ path: path.join(process.cwd(), ".env") });

async function setup0G() {
    const providerUrl = process.env.ZG_RPC_URL || "https://rpc-testnet.0g.ai";
    const privateKey = process.env.AGENT_PRIVATE_KEY;
    const providerAddress = process.env.PROVIDER_ADDRESS;

    if (!privateKey || !providerAddress) {
        console.error("Missing AGENT_PRIVATE_KEY or PROVIDER_ADDRESS in .env");
        process.exit(1);
    }

    const provider = new ethers.JsonRpcProvider(providerUrl);
    const wallet = new ethers.Wallet(privateKey, provider);
    const balance = await provider.getBalance(wallet.address);
    
    console.log(`Wallet Address: ${wallet.address}`);
    console.log(`Wallet Balance: ${ethers.formatEther(balance)} 0G`);

    if (balance === 0n) {
        console.error("Your wallet is empty! Please get tokens from https://faucet.0g.ai/");
        return;
    }

    try {
        console.log("Connecting to 0G Compute Network...");
        const broker = await createZGComputeNetworkBroker(wallet);

        // 1. Check/Create Main Ledger Account (Deposit)
        console.log("Checking Main Ledger Account...");
        try {
            const ledger = await broker.ledger.getLedger();
            const ledgerBalance = BigInt(ledger.balance || 0);
            console.log(`Main Ledger Balance: ${ethers.formatEther(ledgerBalance)} 0G`);
            
            if (ledgerBalance < BigInt(1 * 10**18)) {
                console.log("Main Ledger balance low. Depositing 1 0G...");
                await broker.ledger.depositFund(1);
                console.log("Successfully deposited 1 0G into Main Ledger.");
            }
        } catch (e) {
            console.log("Main Ledger does not exist or error fetching. Depositing 1 0G...");
            await broker.ledger.depositFund(1);
            console.log("Successfully deposited 1 0G into Main Ledger.");
        }

        // 2. Fund the Provider Sub-account
        console.log(`Checking Sub-account for Provider: ${providerAddress}...`);
        try {
            const account = await broker.inference.getAccount(providerAddress);
            console.log(`Sub-account Balance: ${account.balance} units`);
            
            if (BigInt(account.balance) < BigInt(0.5 * 10**18)) {
                console.log("Sub-account balance low. Transferring 1 0G...");
                await broker.ledger.transferFund(providerAddress, 'inference', BigInt(1 * 10**18));
                console.log("Successfully funded Sub-account.");
            } else {
                console.log("Sub-account already has sufficient balance.");
            }
        } catch (e) {
            console.log("Sub-account not found or empty. Transferring 1 0G...");
            await broker.ledger.transferFund(providerAddress, 'inference', BigInt(1 * 10**18));
            console.log("Successfully funded Sub-account.");
        }

        console.log("\n✅ 0G Setup Complete! Your agent is ready for inference.");

    } catch (error) {
        console.error("Error during 0G setup:", error);
    }
}

setup0G();
