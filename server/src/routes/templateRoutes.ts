import { Router } from "express";
import {
  listTemplatesController,
  updateTemplateController,
} from "../controllers/templateController";
import {
  templateStatusParamSchema,
  updateTemplateSchema,
} from "../lib/validators";
import { asyncHandler, validate } from "../middleware/validate";

export const templateRouter = Router();

templateRouter.get("/", asyncHandler(listTemplatesController));

templateRouter.put(
  "/:status",
  validate({
    params: templateStatusParamSchema,
    body: updateTemplateSchema,
  }),
  asyncHandler(updateTemplateController)
);
