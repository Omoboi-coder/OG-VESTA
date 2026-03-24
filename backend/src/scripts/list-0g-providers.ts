import { createZGComputeNetworkBroker } from "@0glabs/0g-serving-broker";
import { ethers } from "ethers";
import dotenv from "dotenv";
import fs from "fs";
import path from "path";

dotenv.config({ path: path.join(process.cwd(), ".env") });

async function listProviders() {
    const providerUrl = process.env.ZG_RPC_URL || "https://rpc-testnet.0g.ai";
    const privateKey = process.env.AGENT_PRIVATE_KEY;

    if (!privateKey) {
        console.error("AGENT_PRIVATE_KEY is missing in .env");
        process.exit(1);
    }

    const provider = new ethers.JsonRpcProvider(providerUrl);
    const wallet = new ethers.Wallet(privateKey, provider);

    try {
        console.log("Connecting to 0G Compute Network...");
        const broker = await createZGComputeNetworkBroker(wallet);
        
        console.log("Fetching providers...");
        const providers = await broker.inference.listService();

        if (providers.length === 0) {
            console.log("No providers found.");
            return;
        }

        console.log(`Found ${providers.length} providers.`);
        providers.forEach((p, i) => {
            console.log(`\n--- Provider ${i} ---`);
            console.log(`Address: ${p[0]}`);
            console.log(`Endpoint: ${p[2]}`);
            console.log(`Model: ${p[6]}`);
        });

        const firstProvider = providers[0];
        console.log("First Provider Found:", firstProvider);

        const configContent = JSON.stringify(firstProvider, (key, value) =>
            typeof value === 'bigint' ? value.toString() : value, 2);
        fs.writeFileSync(path.join(process.cwd(), "provider.config.json"), configContent);
        console.log("Provider info saved to provider.config.json");

    } catch (error) {
        console.error("Error fetching providers:", error);
    }
}

listProviders();
