import { Router } from "express";
import { GetDailyTokensCache, ResetDatabase } from "../service/usage.service.js";

const dashboardRoute = Router();

dashboardRoute.get("/", async (_req, res, next) => {
  try {
    const usage = await GetDailyTokensCache();
    res.render("dashboard", { usage });
  } catch (error) {
    next(error);
  }
});

dashboardRoute.get("/usage", async (_req, res, next) => {
  try {
    res.setHeader("Cache-Control", "no-store");
    res.json({ success: true, usage: await GetDailyTokensCache() });
  } catch (error) {
    next(error);
  }
});

dashboardRoute.delete("/database", async (req, res, next) => {
  if (req.get("X-Confirm-Action") !== "reset-database") {
    return res.status(400).json({
      success: false,
      message: "Confirmação obrigatória ausente."
    });
  }

  try {
    await ResetDatabase();
    res.status(200).json({
      success: true,
      message: "Banco de dados resetado."
    });
  } catch (error) {
    next(error);
  }
});

export default dashboardRoute;