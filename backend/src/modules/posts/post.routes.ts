import type { RequestHandler } from "express";
import multer from "multer";
import { Router } from "express";
import {
  createPost,
  deletePost,
  getFeed,
  getMyPosts,
  getPost,
  updatePost,
} from "./post.controller.js";
import { authenticate, optionalAuthenticate } from "../../middlewares/auth.middleware.js";
import { requireDatabase } from "../../middlewares/database.middleware.js";
import { uploadPost } from "../../middlewares/upload.middleware.js";
import { ApiError } from "../../utils/ApiError.js";

const router = Router();

const uploadPostMedia: RequestHandler = (req, res, next) => {
  uploadPost.array("media", 6)(req, res, (error?: unknown) => {
    if (!error) {
      next();
      return;
    }
    if (error instanceof multer.MulterError) {
      const message =
        error.code === "LIMIT_FILE_SIZE"
          ? "Media files must be 10 MB or smaller"
          : error.code === "LIMIT_UNEXPECTED_FILE"
            ? "Use the media field to upload up to 6 files"
            : error.message;
      next(ApiError.badRequest(message));
      return;
    }
    next(error);
  });
};

router.get("/feed", optionalAuthenticate, requireDatabase, getFeed);
router.get("/mine", authenticate, requireDatabase, getMyPosts);
router.get("/:postId", requireDatabase, getPost);
router.post("/", authenticate, requireDatabase, uploadPostMedia, createPost);
router.put("/:postId", authenticate, requireDatabase, uploadPostMedia, updatePost);
router.delete("/:postId", authenticate, requireDatabase, deletePost);

export default router;
