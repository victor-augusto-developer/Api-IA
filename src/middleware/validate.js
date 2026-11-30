const ALLOWED_ROLES = new Set(["system", "user", "assistant", "tool"]);

export function validateMessages(messages, { maxMessages = 40, maxContentLength = 12_000 } = {}) {
  if (!Array.isArray(messages) || messages.length < 1 || messages.length > maxMessages) return false;
  return messages.every((message) => {
    if (!message || typeof message !== "object" || Array.isArray(message)) return false;
    if (!ALLOWED_ROLES.has(message.role)) return false;
    if (typeof message.content !== "string" || message.content.length < 1 || message.content.length > maxContentLength) return false;
    if (message.name !== undefined && (typeof message.name !== "string" || message.name.length > 64)) return false;
    return true;
  });
}

export function validateCompletionBody(req, res, next) {
  if (!req.body || !validateMessages(req.body.messages)) {
    return res.status(400).json({ error: "Corpo inválido. Envie de 1 a 40 mensagens com role e content em texto." });
  }
  next();
}

export function validateDashboardChatBody(req, res, next) {
  const { message, history = [] } = req.body || {};
  if (typeof message !== "string" || message.trim().length === 0 || message.length > 4000) {
    return res.status(400).json({ error: "A mensagem deve conter entre 1 e 4000 caracteres." });
  }
  if (!Array.isArray(history) || history.length > 20) {
    return res.status(400).json({ error: "Histórico da conversa inválido ou muito longo." });
  }
  if (history.length && !validateMessages(history, { maxMessages: 20, maxContentLength: 4000 })) {
    return res.status(400).json({ error: "Histórico da conversa inválido ou muito longo." });
  }
  if (history.some((item) => item.role === "system" || item.role === "tool")) {
    return res.status(400).json({ error: "O histórico não pode conter mensagens system ou tool." });
  }
  next();
}
