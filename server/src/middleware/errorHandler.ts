import type { NextFunction, Request, Response } from "express";
import { ZodError } from "zod";
import { AppError } from "../lib/errors";

interface ApiErrorResponse {
  error: string;
  details?: unknown;
}

function isDuplicateKeyError(
  error: unknown
): error is { code: number; keyValue?: Record<string, unknown> } {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: unknown }).code === 11000
  );
}

function isJsonSyntaxError(error: unknown): error is SyntaxError {
  return (
    error instanceof SyntaxError &&
    "status" in error &&
    (error as { status?: unknown }).status === 400
  );
}

export function notFoundHandler(req: Request, res: Response): void {
  const payload: ApiErrorResponse = {
    error: "Endpoint not found",
    details: { method: req.method, path: req.originalUrl },
  };
  res.status(404).json(payload);
}

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (err instanceof AppError) {
    const payload: ApiErrorResponse = {
      error: err.message,
      ...(err.details !== undefined ? { details: err.details } : {}),
    };
    res.status(err.statusCode).json(payload);
    return;
  }

  if (err instanceof ZodError) {
    const payload: ApiErrorResponse = {
      error: "Validation failed",
      details: err.flatten(),
    };
    res.status(400).json(payload);
    return;
  }

  if (isJsonSyntaxError(err)) {
    const payload: ApiErrorResponse = {
      error: "Invalid JSON payload",
      details: err.message,
    };
    res.status(400).json(payload);
    return;
  }

  if (isDuplicateKeyError(err)) {
    const payload: ApiErrorResponse = {
      error: "A record with this unique value already exists",
      details: err.keyValue ?? null,
    };
    res.status(409).json(payload);
    return;
  }

  console.error("[Server Error]", err);
  const payload: ApiErrorResponse = {
    error: "Internal server error",
  };
  res.status(500).json(payload);
}
