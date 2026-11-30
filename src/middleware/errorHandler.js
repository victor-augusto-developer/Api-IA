export function errorHandler(error, req, res, _next) {
  if (res.headersSent) return res.end();
  const status = Number(error.status || error.statusCode);
  if ([400, 413, 415, 429].includes(status)) {
    const message = status === 413 ? "Corpo da requisição muito grande." : "Requisição inválida ou temporariamente limitada.";
    return res.status(status).json({ error: message });
  }
  if (process.env.NODE_ENV !== "production") console.error("[Api-IA]", error);
  else console.error("[Api-IA] Falha na requisição", { method: req.method, path: req.path, status: status || 500 });
  return res.status(500).json({ error: "Erro interno. Tente novamente mais tarde." });
}
