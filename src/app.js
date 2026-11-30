import "dotenv/config";
import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";

import dashboardRoute from "./routes/dashboard.routes.js";
import apiRoute from "./routes/api.routes.js";
import chatRoute from "./routes/chat.route.js";
import { init } from "./database/index.js";
import { dashboardAuth } from "./middleware/auth.js";
import { errorHandler } from "./middleware/errorHandler.js";

const app = express();
const port = Number(process.env.PORT || 8080);

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error("PORT precisa ser um número entre 1 e 65535.");
}

app.disable("x-powered-by");
app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  next();
});

app.use(express.json({ limit: "64kb", strict: true }));

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

app.use(express.static(path.join(__dirname, "public"), {
  dotfiles: "deny",
  etag: true,
  maxAge: process.env.NODE_ENV === "production" ? "1h" : 0
}));

app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

await init();

app.get("/health", (_req, res) => {
  res.status(200).json({ status: "ok" });
});

app.use("/v1", apiRoute);
app.use("/api", chatRoute);
app.use("/", dashboardAuth, dashboardRoute);

app.use((_req, res) => {
  res.status(404).json({ error: "Rota não encontrada." });
});

app.use(errorHandler);

const server = app.listen(port, "0.0.0.0", () => {
  console.log(`API iniciada na porta ${port}`);
});

function shutdown(signal) {
  console.log(`Recebido ${signal}. Encerrando servidor...`);
  server.close((error) => {
    if (error) {
      console.error("Erro ao encerrar o servidor:", error);
      process.exitCode = 1;
    }
  });
}

process.once("SIGINT", () => shutdown("SIGINT"));
process.once("SIGTERM", () => shutdown("SIGTERM"));

export default app;