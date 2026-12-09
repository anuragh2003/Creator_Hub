import type { Request, Response, NextFunction } from "express";
import mongoose from "mongoose";

export const requireDatabase = (
  _req: Request,
  res: Response,
  next: NextFunction
): void => {
  if (mongoose.connection.readyState === 1) {
    next();
    return;
  }

  res.setHeader("Retry-After", "5");
  res.status(503).json({
    success: false,
    message: "The database is temporarily unavailable. Please retry shortly.",
    data: { status: "database_unavailable" },
  });
};
