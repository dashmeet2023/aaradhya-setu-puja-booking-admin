import type { NextFunction, Request, RequestHandler, Response } from "express";
import type { ZodTypeAny } from "zod";

export interface ValidationSchemas {
  body?: ZodTypeAny;
  query?: ZodTypeAny;
  params?: ZodTypeAny;
}

export interface ValidatedData<
  TBody = unknown,
  TQuery = unknown,
  TParams = unknown
> {
  body: TBody;
  query: TQuery;
  params: TParams;
}

export function validate(schemas: ValidationSchemas): RequestHandler {
  return (req: Request, res: Response, next: NextFunction): void => {
    try {
      const validated: ValidatedData = {
        body: schemas.body ? schemas.body.parse(req.body) : req.body,
        query: schemas.query ? schemas.query.parse(req.query) : req.query,
        params: schemas.params ? schemas.params.parse(req.params) : req.params,
      };
      res.locals.validated = validated;
      next();
    } catch (error) {
      next(error);
    }
  };
}

export function getValidated<
  TBody = unknown,
  TQuery = unknown,
  TParams = unknown
>(res: Response): ValidatedData<TBody, TQuery, TParams> {
  return res.locals.validated as ValidatedData<TBody, TQuery, TParams>;
}

export type AsyncRouteHandler = (
  req: Request,
  res: Response,
  next: NextFunction
) => Promise<void>;

export function asyncHandler(handler: AsyncRouteHandler): RequestHandler {
  return (req: Request, res: Response, next: NextFunction): void => {
    void handler(req, res, next).catch(next);
  };
}
