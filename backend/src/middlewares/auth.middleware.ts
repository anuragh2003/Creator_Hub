import type { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { env } from "../config/env.js";
import { ApiError } from "../utils/ApiError.js";

export interface JwtPayload {
  userId: string;
  email: string;
  role: "user" | "admin";
  iat?: number;
  exp?: number;
}

declare global {
  namespace Express {
    interface Request {
      user?: JwtPayload;
    }
  }
}

export const authenticate = (req: Request, _res: Response, next: NextFunction): void => {
  try {
    const token = (req.cookies as Record<string, string | undefined>)?.accessToken;

    if (!token) {
      throw ApiError.unauthorized("Authentication token is required");
    }

    const decoded = jwt.verify(token, env.JWT_SECRET) as JwtPayload;
    req.user = decoded;
    next();
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError) {
      next(ApiError.unauthorized("Invalid or expired token"));
    } else {
      next(error);
    }
  }
};

export const optionalAuthenticate = (req: Request, _res: Response, next: NextFunction): void => {
  const token = (req.cookies as Record<string, string | undefined>)?.accessToken;

  if (!token) {
    return next();
  }

  try {
    req.user = jwt.verify(token, env.JWT_SECRET) as JwtPayload;
  } catch {
    req.user = undefined;
  }
  next();
};
