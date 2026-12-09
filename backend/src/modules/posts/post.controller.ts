import type { Request, Response } from "express";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { ApiResponse } from "../../utils/ApiResponse.js";
import { ApiError } from "../../utils/ApiError.js";
import { createPostSchema, updatePostSchema } from "./post.validation.js";
import { postService } from "./post.service.js";

export const createPost = asyncHandler(async (req: Request, res: Response) => {
  const data = createPostSchema.parse(req.body);
  const files = Array.isArray(req.files) ? req.files : [];
  const post = await postService.createPost(req.user!.userId, data, files);
  return ApiResponse.created(res, post, "Post created successfully");
});

export const getFeed = asyncHandler(async (req: Request, res: Response) => {
  const page = Number(req.query.page) || 1;
  const limit = Number(req.query.limit) || 20;
  const result = await postService.getFeed(page, limit, req.user?.userId);
  return ApiResponse.paginated(res, result.posts, result.total, page, limit);
});

export const getMyPosts = asyncHandler(async (req: Request, res: Response) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 20));
  const result = await postService.getMyPosts(req.user!.userId, page, limit);
  return ApiResponse.paginated(res, result.posts, result.total, page, limit);
});

export const getPost = asyncHandler(async (req: Request, res: Response) => {
  const post = await postService.getPost(String(req.params.postId));
  return ApiResponse.success(res, post);
});

export const updatePost = asyncHandler(async (req: Request, res: Response) => {
  const data = updatePostSchema.parse(req.body);
  const files = Array.isArray(req.files) ? req.files : [];
  const result = await postService.updatePost(
    req.user!.userId,
    String(req.params.postId),
    data,
    files
  );
  const message = result.mediaCleanupFailed
    ? "Post updated, but its previous media could not be removed from Cloudinary."
    : "Post updated successfully";
  return ApiResponse.success(res, result.post, message);
});

export const deletePost = asyncHandler(async (req: Request, res: Response) => {
  const result = await postService.deletePost(req.user!.userId, String(req.params.postId));
  const message = result.mediaCleanupFailed
    ? "Post deleted, but its media could not be removed from Cloudinary."
    : "Post deleted successfully";
  return ApiResponse.success(res, result, message);
});
