import type { Request, Response } from "express";
import * as statsService from "../services/statsService";

export async function getStatsController(
  _req: Request,
  res: Response
): Promise<void> {
  const stats = await statsService.getStats();
  res.json(stats);
}
