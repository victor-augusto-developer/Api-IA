import "dotenv/config";
import OpenAI from "openai";

let client;

function getClient() {
  if (!process.env.OPENROUTER_API_KEY) {
    throw new Error("OPENROUTER_API_KEY não foi configurada.");
  }

  if (!client) {
    client = new OpenAI({
      baseURL: "https://openrouter.ai/api/v1",
      apiKey: process.env.OPENROUTER_API_KEY,
      timeout: 60_000,
      maxRetries: 1
    });
  }

  return client;
}

/**
 * Envia mensagens ao provedor de IA.
 * @param {Array<{role: string, content: string}>} messages
 * @param {{stream?: boolean, signal?: AbortSignal}} options
 */
export default async function askAI(messages, { stream = false, signal } = {}) {
  if (!Array.isArray(messages) || messages.length === 0) {
    throw new TypeError("A lista de mensagens é inválida.");
  }

  const request = {
    model: process.env.OPENROUTER_MODEL || "openrouter/auto",
    messages,
    stream
  };

  if (stream) request.stream_options = { include_usage: true };

  return getClient().chat.completions.create(request, { signal });
}