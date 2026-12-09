import type { Request, Response, NextFunction } from "express";
import { ZodError } from "zod";
import { ApiError } from "../utils/ApiError.js";
import { isDatabaseConnectionError } from "../utils/databaseErrors.js";
import { env } from "../config/env.js";

function isDatabaseUnavailableError(error: unknown): boolean {
  return isDatabaseConnectionError(error) || (
    error instanceof Error &&
    error.name === "MongooseError" &&
    /buffering timed out|before initial connection/i.test(error.message)
  );
}

export const errorHandler = (
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void => {
  if (err instanceof ZodError) {
    res.status(400).json({
      success: false,
      message: "Validation error",
      errors: err.flatten().fieldErrors,
    });
    return;
  }

  if (err instanceof ApiError) {
    res.status(err.statusCode).json({
      success: false,
      message: err.message,
      errors: err.errors,
      ...(env.NODE_ENV === "development" ? { stack: err.stack } : {}),
    });
    return;
  }

  if (isDatabaseUnavailableError(err)) {
    console.warn(
      `Database operation could not reach MongoDB (${err instanceof Error ? err.name : "UnknownError"}).`
    );
    res.setHeader("Retry-After", "5");
    res.status(503).json({
      success: false,
      message: "The database is temporarily unavailable. Please retry shortly.",
      data: { status: "database_unavailable" },
    });
    return;
  }

  if (err && typeof err === "object" && "code" in err && (err as { code: unknown }).code === 11000) {
    res.status(409).json({
      success: false,
      message: "Duplicate key error: resource already exists",
    });
    return;
  }

  const message = err instanceof Error ? err.message : "Internal server error";
  console.error("Unhandled error:", err);

  res.status(500).json({
    success: false,
    message: env.NODE_ENV === "development" ? message : "Internal server error",
    ...(env.NODE_ENV === "development" && err instanceof Error ? { stack: err.stack } : {}),
  });
};

export const notFoundHandler = (_req: Request, res: Response): void => {
  res.status(404).json({
    success: false,
    message: "Route not found",
  });
};
