import { ChatService, ChatMessage } from "../services/ChatService";
import dotenv from "dotenv";
import path from "path";

dotenv.config({ path: path.join(process.cwd(), ".env") });

async function testChat() {
    console.log("🚀 Starting 0G Chat Verification Test...");
    const chatService = new ChatService();

    const history: ChatMessage[] = [];
    const testMessage = "I want to swap 0.1 WETH for USDC on Base Sepolia";

    console.log(`User: ${testMessage}`);
    
    try {
        const response = await chatService.chat(history, testMessage);
        console.log("\n-----------------------------------");
        console.log(`Assistant Response:\n${response}`);
        console.log("-----------------------------------\n");

        if (response.toLowerCase().includes("summary") || response.includes("{") || response.length > 20) {
            console.log("✅ Verification Successful: Received a valid response from 0G Inference!");
        } else {
            console.log("⚠️ Verification Warning: Received a short or unexpected response.");
        }
    } catch (error: any) {
        console.error("❌ Verification Failed:", error.message);
    }
}

testChat();
