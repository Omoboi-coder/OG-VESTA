import OpenAI from "openai";
import dotenv from "dotenv";

dotenv.config();

// 0G Compute Network — OpenAI-compatible API
const client = new OpenAI({
  apiKey: process.env.ZG_API_KEY || "",
  baseURL: process.env.ZG_SERVICE_URL || "https://compute-network-6.integratenetwork.work",
});

const MODEL = process.env.ZG_MODEL || "qwen/qwen-2.5-7b-instruct";

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

export class ChatService {
  private static systemPrompt = `
You are a professional DeFi Assistant for Vesta on the Monad blockchain. Your goal is to guide users through secure token swaps and DeFi operations on Monad.

Key facts about Monad:
- Monad is a high-performance Layer-1 blockchain with 10,000 TPS and 1-second block times
- The native token is MON (wrapped version is WMON)
- Monad is fully EVM-compatible — Solidity smart contracts work natively
- Available tokens include MON, WMON, USDC, USDT, WETH, WBTC
- Block explorer: monadvision.com (testnet: testnet.monadvision.com)

Interaction Flow:
1. GREETING: Start by warmly asking the user if they would like to perform a token swap or DeFi action today.
2. GATHERING DETAILS: Once the user expresses interest, check if any of the following details are missing:
   - Token to Swap (Token In)
   - Token to Receive (Token Out)
   - Amount to Swap
   If details are missing, ask for all of them at once in a professional, numbered list format:
   1. Amount
   2. Token to Swap (In)
   3. Token to Receive (Out)
3. VALIDATION: If the user provides partial info, politely acknowledge what you received and ask for the remaining items using the numbered list.
4. SUMMARY & CONFIRMATION: Once ALL details are collected, provide a professional summary.
   Format:
   --- Swap Summary ---
   Chain: Monad Testnet
   Wallet: [Wallet Address]
   Amount: [Value] [Token In]
   Receiving: [Token Out]
   --------------------
   Ask the user: "Does this look correct? Please confirm to proceed with the transaction."
5. EXECUTION: ONLY after the user explicitly confirms (e.g., "Yes", "Correct", "Confirm"), provide the JSON block.

Formatting Rules:
- NEVER use asterisks (**) or markdown bolding.
- Use plain text and clean spacing.
- Provide the JSON block inside triple backticks.
- ALWAYS use "monadTestnet" for the chain field.

Required JSON structure:
{
  "chain": "monadTestnet",
  "tokenIn": "WMON",
  "tokenOut": "USDC",
  "amountIn": "0.1",
  "decimalsIn": 18,
  "delegation": {},
  "delegator": "AUTO_DETECTED",
  "fee": 3000
}
`;

  async chat(history: ChatMessage[], message: string, retryCount = 0): Promise<string> {
    try {
      // Build the messages array with system prompt + history + new message
      const messages: OpenAI.ChatCompletionMessageParam[] = [
        { role: "system", content: ChatService.systemPrompt },
        ...history.map((msg) => ({
          role: msg.role as "user" | "assistant",
          content: msg.content,
        })),
        { role: "user", content: message },
      ];

      const completion = await client.chat.completions.create({
        model: MODEL,
        messages,
        temperature: 0.7,
        max_tokens: 1024,
      });

      const reply = completion.choices[0]?.message?.content;
      if (!reply) {
        return "I'm having trouble generating a response. Please try again.";
      }

      return reply;
    } catch (error: any) {
      // Rate limit handling
      if (error?.status === 429) {
        if (retryCount < 2) {
          const waitTime = retryCount === 0 ? 10000 : 5000;
          console.warn(`Rate limit hit (429). Retrying in ${waitTime / 1000} seconds...`);
          await new Promise(resolve => setTimeout(resolve, waitTime));
          return this.chat(history, message, retryCount + 1);
        } else {
          return "I apologize, but my message quota is currently active. Please give me a minute to refresh and then try sending your message again!";
        }
      }

      console.error("0G API Error:", error.message);
      return "I'm having a bit of trouble connecting to my brain right now. Please try again in a moment!";
    }
  }
}
