import "dotenv/config";
import express from "express";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import askAI from "../service/ia.service.js";
import { saveUsage, GetDailyTokensCache } from "../service/usage.service.js";
import { dashboardAuth } from "../middleware/auth.js";
import { rateLimit } from "../middleware/rateLimit.js";
import { validateDashboardChatBody } from "../middleware/validate.js";

const chatRoute = express.Router();
const SYSTEM_PROMPT = readFileSync(new URL("../prompt/ChatDashboard.txt", import.meta.url), "utf8");
const SYSTEM_INFO = readFileSync(new URL("../prompt/SystemInfo.txt", import.meta.url), "utf8");

chatRoute.use(dashboardAuth, rateLimit({
  windowMs: 60_000,
  max: Number(process.env.CHAT_RATE_LIMIT) || 10
}));

chatRoute.post("/chat", validateDashboardChatBody, async (req, res, next) => {
  const startedAt = Date.now();

  try {
    const { message, history } = req.body;
    const tokensData = await GetDailyTokensCache();
    const tokensUsed = tokensData
      .map((item) => `${item.day}: ${item.tokens} tokens`)
      .join("\n");

    const systemInfo = SYSTEM_INFO
      .replace("{PORT}", process.env.PORT || "8080")
      .replace("{RUNTIME}", process.env.RUNTIME || "desktop");

    const messages = [
      {
        role: "system",
        content: `${SYSTEM_PROMPT.replace("{TOKENS}", tokensUsed)}\n\n${systemInfo}`
      },
      ...history,
      { role: "user", content: message }
    ];

    const response = await askAI(messages);
    const content = response.choices?.[0]?.message?.content;

    if (typeof content !== "string") {
      throw new Error("O provedor retornou uma resposta em formato inesperado.");
    }

    if (response.usage) {
      await saveUsage({
        model: response.model || process.env.OPENROUTER_MODEL || "unknown",
        prompt_tokens: response.usage.prompt_tokens || 0,
        completion_tokens: response.usage.completion_tokens || 0,
        total_tokens: response.usage.total_tokens || 0,
        response_time: Date.now() - startedAt
      });
    }

    res.json({ response: content, usage: response.usage || null });
  } catch (error) {
    next(error);
  }
});

export default chatRoute;