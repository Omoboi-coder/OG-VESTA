import OpenAI from "openai";

const openai = new OpenAI({
  apiKey: process.env.ZEROG_API_KEY || "", 
  baseURL: process.env.ZEROG_INFERENCE_ENDPOINT || "https://inference.0g.ai", 
});

async function listModels() {
  console.log("🚀 Listing models on 0G Network...");
  console.log(`Endpoint: ${process.env.ZEROG_INFERENCE_ENDPOINT || "https://inference.0g.ai"}`);

  if (!process.env.ZEROG_API_KEY) {
    console.error("❌ ERROR: ZEROG_API_KEY is not defined in your environment.");
    return;
  }

  try {
    const list = await openai.models.list();
    
    console.log("\n✅ Available Models:");
    console.log("-----------------------------------------");
    list.data.forEach((model) => {
      console.log(`- ${model.id}`);
    });
    console.log("-----------------------------------------");
    
    const targetModel = process.env.ZEROG_MODEL || "qwen-2.5-7b-instruct";
    const found = list.data.some(m => m.id === targetModel);
    
    if (found) {
      console.log(`\n✨ SUCCESS: Your target model '${targetModel}' is available!`);
    } else {
      console.log(`\n⚠️  WARNING: Your target model '${targetModel}' was not found in the list.`);
    }

  } catch (error: any) {
    console.error("\n❌ Error connecting to 0G Network:");
    console.error(error.message);
    if (error.status === 401) {
      console.log("\n💡 Hint: Your ZEROG_API_KEY is invalid or has expired.");
    }
  }
}

listModels();
