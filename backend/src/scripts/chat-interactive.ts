import { ChatService, ChatMessage } from "../services/ChatService";
import * as readline from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";
import dotenv from "dotenv";

dotenv.config();

async function startInteractiveChat() {
  const chatService = new ChatService();
  const rl = readline.createInterface({ input, output });
  const history: ChatMessage[] = [];

  console.log("\n--- 0G Network Interactive DeFi Assistant ---");
  console.log("Type 'exit' or 'quit' to end the session.\n");

  // Initial greeting from the model
  const initialMessage = "Hello! I'm your 0G DeFi Assistant.";
  console.log(`\x1b[36mAssistant:\x1b[0m ${initialMessage}`);
  history.push({ role: "assistant", content: initialMessage });

  while (true) {
    const userInput = await rl.question("\x1b[32mYou:\x1b[0m ");

    if (userInput.toLowerCase() === "exit" || userInput.toLowerCase() === "quit") {
      console.log("\nGoodbye!");
      rl.close();
      break;
    }

    if (!userInput.trim()) continue;

    process.stdout.write("\x1b[33mThinking...\x1b[0m\r");

    try {
      const reply = await chatService.chat(history, userInput);
      
      // Clear "Thinking..." line
      process.stdout.write(" ".repeat(20) + "\r");

      console.log(`\x1b[36mAssistant:\x1b[0m ${reply}\n`);

      // Update history
      history.push({ role: "user", content: userInput });
      history.push({ role: "assistant", content: reply });

    } catch (error: any) {
      console.error("\n\x1b[31mError:\x1b[0m", error.message);
    }
  }
}

startInteractiveChat().catch(console.error);
