import express from "express";
import askAI from "../service/ia.service.js";
import { saveUsage } from "../service/usage.service.js";
import { apiKeyAuth } from "../middleware/auth.js";
import { rateLimit } from "../middleware/rateLimit.js";
import { validateCompletionBody } from "../middleware/validate.js";

const apiRoute = express.Router();
apiRoute.use(apiKeyAuth, rateLimit({
  windowMs: 60_000,
  max: Number(process.env.API_RATE_LIMIT) || 20
}));

apiRoute.post("/chat/completions", validateCompletionBody, async (req, res, next) => {
  const startedAt = Date.now();
  const controller = new AbortController();

  const abort = () => {
    if (!res.writableEnded) controller.abort();
  };

  req.once("aborted", abort);
  res.once("close", abort);

  try {
    res.status(200);
    res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
    res.setHeader("Cache-Control", "no-cache, no-transform");
    res.setHeader("Connection", "keep-alive");
    res.setHeader("X-Accel-Buffering", "no");
    res.flushHeaders?.();

    const stream = await askAI(req.body.messages, {
      stream: true,
      signal: controller.signal
    });

    let usage = null;
    let model = process.env.OPENROUTER_MODEL || "openrouter/auto";

    for await (const chunk of stream) {
      if (controller.signal.aborted) break;
      if (chunk.model) model = chunk.model;
      if (chunk.usage) usage = chunk.usage;

      const delta = chunk.choices?.[0]?.delta;
      if (delta && (delta.content || delta.tool_calls)) {
        res.write(`data: ${JSON.stringify({
          choices: [{ delta }]
        })}\n\n`);
      }
    }

    if (usage && !controller.signal.aborted) {
      await saveUsage({
        model,
        prompt_tokens: usage.prompt_tokens || 0,
        completion_tokens: usage.completion_tokens || 0,
        total_tokens: usage.total_tokens || 0,
        response_time: Date.now() - startedAt
      });
    }

    if (!res.destroyed && !controller.signal.aborted) {
      res.write("data: [DONE]\n\n");
      res.end();
    }
  } catch (error) {
    if (controller.signal.aborted || res.destroyed) return;
    if (res.headersSent) {
      res.write(`data: ${JSON.stringify({ error: { message: "Falha ao processar a solicitação." } })}\n\n`);
      res.end();
      return;
    }
    next(error);
  } finally {
    req.removeListener("aborted", abort);
    res.removeListener("close", abort);
  }
});

export default apiRoute;