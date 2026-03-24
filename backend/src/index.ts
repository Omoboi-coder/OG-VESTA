import dotenv from "dotenv";
dotenv.config();

import express from "express";
import cors from "cors";
import { setupSwagger } from "./config/swagger";
import { getQuote } from "./controllers/QuoteController";
import { redeemSwap } from "./controllers/RedeemController";
import { getAgentInfo } from "./controllers/AgentController";
import { handleChat } from "./controllers/ChatController";

const app = express();
const port = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

setupSwagger(app, port);

app.get("/api/quote", getQuote);
app.get("/api/agent", getAgentInfo);
app.post("/api/redeem", redeemSwap);
app.post("/api/chat", handleChat);

app.get("/", (req, res) => {
  res.send("Agentic DeFi Flow is alive.");
});

app.listen(port, () => {
  console.log(`[server]: Server is running at http://localhost:${port}`);
  console.log(`[swagger]: Documentation available at http://localhost:${port}/api-docs`);
});
