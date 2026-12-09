import type { Request, Response } from "express";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { ApiResponse } from "../../utils/ApiResponse.js";
import {
  createCollectionSchema,
  renameCollectionSchema,
  savePostSchema,
} from "./saved.validation.js";
import { savedService } from "./saved.service.js";

function getPagination(req: Request) {
  return {
    page: Math.max(1, Number(req.query.page) || 1),
    limit: Math.min(50, Math.max(1, Number(req.query.limit) || 20)),
  };
}

export const getSavedPostIds = asyncHandler(async (req: Request, res: Response) => {
  const postIds = await savedService.getSavedPostIds(req.user!.userId);
  return ApiResponse.success(res, { postIds }, "Saved post IDs retrieved");
});

export const getSavedStatus = asyncHandler(async (req: Request, res: Response) => {
  const status = await savedService.getSavedStatus(
    req.user!.userId,
    String(req.params.postId)
  );
  return ApiResponse.success(res, status, "Saved post status retrieved");
});

export const getSavedPosts = asyncHandler(async (req: Request, res: Response) => {
  const { page, limit } = getPagination(req);
  const result = await savedService.getSavedPosts(req.user!.userId, page, limit);
  return ApiResponse.paginated(res, result.posts, result.total, page, limit);
});

export const getCollections = asyncHandler(async (req: Request, res: Response) => {
  const collections = await savedService.getCollections(req.user!.userId);
  return ApiResponse.success(res, collections, "Collections retrieved");
});

export const getCollectionPosts = asyncHandler(async (req: Request, res: Response) => {
  const { page, limit } = getPagination(req);
  const result = await savedService.getCollectionPostsById(
    req.user!.userId,
    String(req.params.collectionId),
    page,
    limit
  );
  return ApiResponse.paginated(res, result.posts, result.total, page, limit);
});

export const savePost = asyncHandler(async (req: Request, res: Response) => {
  const { collectionIds } = savePostSchema.parse(req.body ?? {});
  const result = await savedService.savePost(
    req.user!.userId,
    String(req.params.postId),
    collectionIds
  );
  return ApiResponse.success(res, result, "Post saved");
});

export const unsavePost = asyncHandler(async (req: Request, res: Response) => {
  const result = await savedService.unsavePost(
    req.user!.userId,
    String(req.params.postId)
  );
  return ApiResponse.success(res, result, "Post removed from All Saved and your collections");
});

export const createCollection = asyncHandler(async (req: Request, res: Response) => {
  const { name } = createCollectionSchema.parse(req.body);
  const collection = await savedService.createCollection(req.user!.userId, name);
  return ApiResponse.created(res, collection, "Collection created");
});

export const renameCollection = asyncHandler(async (req: Request, res: Response) => {
  const { name } = renameCollectionSchema.parse(req.body);
  const collection = await savedService.renameCollection(
    req.user!.userId,
    String(req.params.collectionId),
    name
  );
  return ApiResponse.success(res, collection, "Collection renamed");
});

export const deleteCollection = asyncHandler(async (req: Request, res: Response) => {
  const result = await savedService.deleteCollection(
    req.user!.userId,
    String(req.params.collectionId)
  );
  return ApiResponse.success(res, result, "Collection deleted");
});

export const addPostToCollection = asyncHandler(async (req: Request, res: Response) => {
  const result = await savedService.addPostToCollection(
    req.user!.userId,
    String(req.params.collectionId),
    String(req.params.postId)
  );
  return ApiResponse.success(res, result, "Post added to collection");
});

export const removePostFromCollection = asyncHandler(async (req: Request, res: Response) => {
  const result = await savedService.removePostFromCollection(
    req.user!.userId,
    String(req.params.collectionId),
    String(req.params.postId)
  );
  return ApiResponse.success(res, result, "Post removed from collection");
});
