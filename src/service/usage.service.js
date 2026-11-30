import { db } from "../database/index.js";

let dailyTokensCache = null;

export async function saveUsage(data) {
  const database = await db;
  const model = typeof data.model === "string" ? data.model.slice(0, 200) : "unknown";
  const values = [
    model,
    safeInteger(data.prompt_tokens),
    safeInteger(data.completion_tokens),
    safeInteger(data.total_tokens),
    safeInteger(data.response_time)
  ];

  await database.run(
    `INSERT INTO ai_usage (
      model, prompt_tokens, completion_tokens, total_tokens, response_time
    ) VALUES (?, ?, ?, ?, ?)`,
    values
  );
  ClearCache();
}

function safeInteger(value) {
  const number = Number(value);
  return Number.isSafeInteger(number) && number >= 0 ? number : 0;
}

export async function getDailyTokens() {
  const database = await db;
  return database.all(`
    SELECT DATE(created_at) AS day, COALESCE(SUM(total_tokens), 0) AS tokens
    FROM ai_usage
    GROUP BY DATE(created_at)
    ORDER BY DATE(created_at)
  `);
}

export async function ResetDatabase() {
  const database = await db;
  await database.run("DELETE FROM ai_usage");
  ClearCache();
}

export async function GetDailyTokensCache() {
  if (dailyTokensCache !== null) return dailyTokensCache;
  dailyTokensCache = await getDailyTokens();
  return dailyTokensCache;
}

export function ClearCache() {
  dailyTokensCache = null;
}