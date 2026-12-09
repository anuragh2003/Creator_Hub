import type { Request, Response } from "express";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { ApiResponse } from "../../utils/ApiResponse.js";
import { userService } from "./user.service.js";
import { updateProfileSchema } from "./user.validation.js";
import { ApiError } from "../../utils/ApiError.js";
import { postService } from "../posts/post.service.js";

export const getProfile = asyncHandler(async (req: Request, res: Response) => {
  const user = await userService.getProfile(String(req.params.identifier), req.user);
  return ApiResponse.success(res, user, "User profile retrieved");
});

export const getCreatorPosts = asyncHandler(async (req: Request, res: Response) => {
  const profile = await userService.getProfile(String(req.params.identifier), req.user);
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 20));
  const result = await postService.getCreatorPosts(profile._id.toString(), page, limit);
  return ApiResponse.paginated(res, result.posts, result.total, page, limit);
});

export const updateProfile = asyncHandler(async (req: Request, res: Response) => {
  const data = updateProfileSchema.parse(req.body);
  const user = await userService.updateProfile(req.user!.userId, data);
  return ApiResponse.success(res, user, "Profile updated successfully");
});

export const updateProfileById = asyncHandler(async (req: Request, res: Response) => {
  if (String(req.params.id) !== req.user!.userId) {
    throw ApiError.forbidden("You can only update your own profile");
  }
  const data = updateProfileSchema.parse(req.body);
  const user = await userService.updateProfile(req.user!.userId, data);
  return ApiResponse.success(res, user, "Profile updated successfully");
});

export const uploadAvatar = asyncHandler(async (req: Request, res: Response) => {
  if (!req.file) throw ApiError.badRequest("Profile picture is required");
  const user = await userService.uploadAvatar(req.user!.userId, req.file);
  return ApiResponse.success(res, user, "Profile picture updated");
});
