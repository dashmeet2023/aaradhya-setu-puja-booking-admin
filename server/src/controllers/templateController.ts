import type { Request, Response } from "express";
import type { UpdateTemplateInput } from "../lib/validators";
import type { NotifiableStatus } from "../lib/workflow";
import { getValidated } from "../middleware/validate";
import * as templateService from "../services/templateService";

export async function listTemplatesController(
  _req: Request,
  res: Response
): Promise<void> {
  const templates = await templateService.listTemplates();
  res.json({ data: templates });
}

export async function updateTemplateController(
  _req: Request,
  res: Response
): Promise<void> {
  const { body, params } = getValidated<
    UpdateTemplateInput,
    unknown,
    { status: NotifiableStatus }
  >(res);

  const template = await templateService.updateTemplate(
    params.status,
    body.body
  );
  res.json({ template });
}
