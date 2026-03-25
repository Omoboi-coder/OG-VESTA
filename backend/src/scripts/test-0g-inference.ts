import { ChatService } from "../services/ChatService";
import dotenv from "dotenv";

dotenv.config();

async function test0GInference() {
  console.log("🚀 Initializing 0G Network Inference Test...");
  console.log(`Model: ${process.env.ZEROG_MODEL || "qwen-2.5-7b-instruct"}`);
  console.log(`Endpoint: ${process.env.ZEROG_INFERENCE_ENDPOINT || "https://inference.0g.ai"}`);
  
  const chatService = new ChatService();
  
  const testMessage = "Hello! Can you help me swap 0.1 WETH for USDC on Base Sepolia?";
  const history = [];

  console.log("\n💬 Sending test message to 0G Network...");
  console.log(`User: ${testMessage}`);

  try {
    const startTime = Date.now();
    const reply = await chatService.chat(history as any, testMessage);
    const duration = (Date.now() - startTime) / 1000;

    console.log("\n✅ Response Received from 0G Network:");
    console.log("-----------------------------------------");
    console.log(reply);
    console.log("-----------------------------------------");
    console.log(`\n⏱️ Response Time: ${duration.toFixed(2)}s`);
    
    if (reply.includes("--- Swap Summary ---") || reply.toLowerCase().includes("base sepolia")) {
      console.log("\n✨ SUCCESS: The model correctly identified the DeFi intent!");
    } else {
      console.log("\n⚠️ WARNING: The response didn't follow the expected DeFi format. Check the system prompt.");
    }

  } catch (error: any) {
    console.error("\n❌ Test Failed:");
    console.error(error.message);
    if (error.status === 401) {
      console.log("\n💡 Hint: Check your ZEROG_API_KEY in the .env file.");
    }
  }
}

test0GInference();
