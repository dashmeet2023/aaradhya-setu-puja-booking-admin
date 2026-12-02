import { Router } from "express";
import { getStatsController } from "../controllers/statsController";
import { asyncHandler } from "../middleware/validate";

export const statsRouter = Router();

statsRouter.get("/", asyncHandler(getStatsController));
