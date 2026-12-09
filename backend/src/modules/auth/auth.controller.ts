import type { Request, Response } from "express";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { ApiResponse } from "../../utils/ApiResponse.js";
import {
  registerSchema,
  loginSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  changePasswordSchema,
} from "./auth.validation.js";
import { authService } from "./auth.service.js";
import { UserModel } from "../users/user.model.js";
import { ApiError } from "../../utils/ApiError.js";

export const register = asyncHandler(async (req: Request, res: Response) => {
  const data = registerSchema.parse(req.body);
  const result = await authService.register(data);
  setTokenCookie(res, result.token);
  return ApiResponse.created(res, { user: result.user }, "Account created successfully.");
});

export const login = asyncHandler(async (req: Request, res: Response) => {
  const data = loginSchema.parse(req.body);
  const result = await authService.login(data);
  setTokenCookie(res, result.token);
  return ApiResponse.success(res, { user: result.user }, "Welcome back!");
});

export const getMe = asyncHandler(async (req: Request, res: Response) => {
  const user = await UserModel.findById(req.user!.userId).select(
    "-passwordHash -resetPasswordToken -resetPasswordExpires"
  );
  if (!user) throw ApiError.unauthorized("Invalid or expired token");
  return ApiResponse.success(res, { user }, "Current user identity");
});

export const logout = asyncHandler(async (_req: Request, res: Response) => {
  clearTokenCookie(res);
  return ApiResponse.success(res, null, "Logged out successfully");
});

export const forgotPassword = asyncHandler(async (req: Request, res: Response) => {
  const data = forgotPasswordSchema.parse(req.body);
  await authService.forgotPassword(data.email);
  return ApiResponse.success(
    res,
    null,
    "If an account exists for that email, password reset instructions have been sent"
  );
});

export const resetPassword = asyncHandler(async (req: Request, res: Response) => {
  const data = resetPasswordSchema.parse(req.body);
  await authService.resetPassword(data.token, data.password);
  return ApiResponse.success(res, null, "Password reset successful");
});

export const changePassword = asyncHandler(async (req: Request, res: Response) => {
  const data = changePasswordSchema.parse(req.body);
  await authService.changePassword(req.user!.userId, data.currentPassword, data.password);
  clearTokenCookie(res);
  return ApiResponse.success(res, null, "Password changed successfully");
});

function setTokenCookie(res: Response, token: string): void {
  res.cookie("accessToken", token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 24 * 60 * 60 * 1000,
  });
}

function clearTokenCookie(res: Response): void {
  res.clearCookie("accessToken", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
  });
}
