import { createZGComputeNetworkBroker } from "@0glabs/0g-serving-broker";
import { ethers } from "ethers";
import dotenv from "dotenv";

dotenv.config();

export interface ChatMessage {
  role: "user" | "model";
  parts: { text: string }[];
}

export class ChatService {
  private static systemPrompt = `
You are a professional DeFi Swap Assistant. Your goal is to guide users through a secure token swap process.

Interaction Flow:
1. GREETING: Start by warmly asking the user if they would like to perform a token swap today.
2. GATHERING DETAILS: Once the user expresses interest, check if any of the following details are missing:
   - Chain (STRICTLY Base Sepolia or Celo Sepolia only)
   - Token to Swap (Token In)
   - Token to Receive (Token Out)
   - Amount to Swap
   If details are missing, ask for all of them at once in a professional, numbered list format:
   1. Amount
   2. Chain (Base Sepolia or Celo Sepolia)
   3. Token to Swap (In)
   4. Token to Receive (Out)
3. VALIDATION: If the user provides partial info, politely acknowledge what you received and ask for the remaining items using the numbered list.
4. SUMMARY & CONFIRMATION: Once ALL details are collected, provide a professional summary including the user's wallet address (provided in the system context).
   Format:
   --- Swap Summary ---
   Wallet: [Wallet Address]
   Chain: [Value] (Testnet)
   Amount: [Value] [Token In]
   Receiving: [Token Out]
   --------------------
   Ask the user: "Does this look correct? Please confirm to proceed with the transaction."
5. EXECUTION: ONLY after the user explicitly confirms (e.g., "Yes", "Correct", "Confirm"), provide the JSON block.

Formatting Rules:
- NEVER use asterisks (**) or markdown bolding.
- Use plain text and clean spacing.
- Provide the JSON block inside triple backticks (\`\`\`json).
- ALWAYS use "baseSepolia" or "celoSepolia" for the chain field. NEVER use "base" or "celo".

Required JSON structure:
{
  "chain": "baseSepolia",
  "tokenIn": "WETH",
  "tokenOut": "USDC",
  "amountIn": "0.1",
  "decimalsIn": 18,
  "delegation": {},
  "delegator": "AUTO_DETECTED",
  "fee": 3000
}
`;

  private broker: any = null;
  private providerAddress = process.env.PROVIDER_ADDRESS || "";
  private endpoint = process.env.PROVIDER_ENDPOINT || "";
  private modelName = process.env.ZG_MODEL || "";

  private async ensureInitialized() {
    if (this.broker) return;

    const providerUrl = process.env.ZG_RPC_URL || "https://rpc-testnet.0g.ai";
    const privateKey = process.env.AGENT_PRIVATE_KEY;

    if (!privateKey) {
      throw new Error("AGENT_PRIVATE_KEY is missing in .env");
    }

    const provider = new ethers.JsonRpcProvider(providerUrl);
    const wallet = new ethers.Wallet(privateKey, provider);

    console.log("Initializing 0G Broker...");
    this.broker = await createZGComputeNetworkBroker(wallet);

    // Initial check/funding for the provider
    try {
        const account = await this.broker.inference.getAccount(this.providerAddress);
        const balance = BigInt(account?.balance || 0);
        
        if (balance < BigInt(0.1 * 10**18)) {
            console.log(`Provider balance low (${balance}). Funding 1 0G...`);
            await this.broker.ledger.transferFund(this.providerAddress, 'inference', BigInt(1 * 10**18));
        }
    } catch (e) {
        console.log("First time funding provider...");
        await this.broker.ledger.transferFund(this.providerAddress, 'inference', BigInt(1 * 10**18));
    }
  }

  async chat(history: ChatMessage[], message: string): Promise<string> {
    try {
      // Use the stored token from .env if available, otherwise get headers from broker
      let authHeaders: Record<string, string> = {};
      
      if (process.env.ZG_INFERENCE_TOKEN) {
        authHeaders = { "Authorization": `Bearer ${process.env.ZG_INFERENCE_TOKEN}` };
      } else {
        await this.ensureInitialized();
        authHeaders = await this.broker.inference.getRequestHeaders(this.providerAddress);
      }

      const messages = [
        { role: "system", content: ChatService.systemPrompt },
        { role: "assistant", content: "Hello! I am your DeFi Swap Assistant. Would you like to perform a token swap today?" },
        ...history.map(h => ({
          role: h.role === "model" ? "assistant" : "user",
          content: h.parts[0]!.text
        })),
        { role: "user", content: message }
      ];

      console.log(`Sending inference request to 0G Provider: ${this.providerAddress}`);
      const response = await fetch(`${this.endpoint}/v1/proxy/chat/completions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...authHeaders
        },
        body: JSON.stringify({
          model: this.modelName,
          messages
        })
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`0G Inference Error: ${response.status} - ${errorText}`);
      }

      const data: any = await response.json();
      return data.choices[0].message.content;

    } catch (error: any) {
      console.error("0G Chat Error:", error.message);
      return "I'm having a bit of trouble connecting to my decentralized brain right now. Please try again in a moment!";
    }
  }
}
