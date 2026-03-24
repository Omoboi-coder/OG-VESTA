import OpenAI from "openai";
import dotenv from "dotenv";

dotenv.config();

// Standard 0G Inference Provider (OpenAI Compatible)
// For hackathon reliability, we typically point to a 0G provider gateway
const openai = new OpenAI({
  apiKey: process.env.ZEROG_API_KEY || "", // Your 0G provider key or signature-based key
  baseURL: process.env.ZEROG_INFERENCE_ENDPOINT || "https://inference.0g.ai", // Default 0G endpoint
});

const model_name = process.env.ZEROG_MODEL || "qwen-2.5-7b-instruct"; // Using Qwen 2.5 7B Instruct as requested

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

export class ChatService {
  private static systemPrompt = `
You are a professional DeFi Swap Assistant on the 0G Network. Your goal is to guide users through a secure token swap process.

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
4. SUMMARY & CONFIRMATION: Once ALL details are collected, provide a professional summary.
   Format:
   --- Swap Summary ---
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
- ALWAYS use "baseSepolia" or "celoSepolia" for the chain field.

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

  async chat(history: ChatMessage[], message: string): Promise<string> {
    try {
      const response = await openai.chat.completions.create({
        model: model_name,
        messages: [
          { role: "system", content: ChatService.systemPrompt },
          ...history,
          { role: "user", content: message }
        ],
        temperature: 0.7,
      });

      return response.choices[0]?.message?.content || "I didn't receive a response from the 0G Network.";
    } catch (error: any) {
      console.error("0G Inference Error:", error.message);
      
      if (error.status === 401) {
        return "It seems there's an issue with my 0G API Key. Please verify the credentials.";
      }
      
      return "I'm having a bit of trouble connecting to the 0G decentralized network right now. Please try again in a moment!";
    }
  }
}
