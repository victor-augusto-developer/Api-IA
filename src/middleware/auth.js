import { timingSafeEqual } from "node:crypto";

function safeEqual(left, right) {
  const a = Buffer.from(String(left));
  const b = Buffer.from(String(right));
  return a.length === b.length && timingSafeEqual(a, b);
}

function unauthorized(res, challenge) {
  res.setHeader("WWW-Authenticate", challenge);
  return res.status(401).json({ error: "Autenticação necessária." });
}

export function apiKeyAuth(req, res, next) {
  const expected = process.env.API_KEY;
  if (!expected || expected.length < 32) {
    return res.status(503).json({ error: "API indisponível: configure uma API_KEY forte." });
  }
  const match = /^Bearer\s+(.+)$/i.exec(req.get("authorization") || "");
  if (!match || !safeEqual(match[1], expected)) return unauthorized(res, 'Bearer realm="Api-IA"');
  next();
}

export function dashboardAuth(req, res, next) {
  const username = process.env.DASHBOARD_USER;
  const password = process.env.DASHBOARD_PASSWORD;
  if (!username || !password || password.length < 16) {
    return res.status(503).send("Painel indisponível: configure DASHBOARD_USER e DASHBOARD_PASSWORD.");
  }
  const match = /^Basic\s+(.+)$/i.exec(req.get("authorization") || "");
  if (!match) return unauthorized(res, 'Basic realm="Api-IA Dashboard", charset="UTF-8"');
  const decoded = Buffer.from(match[1], "base64").toString("utf8");
  const separator = decoded.indexOf(":");
  if (separator < 0) return unauthorized(res, 'Basic realm="Api-IA Dashboard", charset="UTF-8"');
  if (!safeEqual(decoded.slice(0, separator), username) || !safeEqual(decoded.slice(separator + 1), password)) {
    return unauthorized(res, 'Basic realm="Api-IA Dashboard", charset="UTF-8"');
  }
  next();
}
