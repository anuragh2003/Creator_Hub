import { Router } from "express";
import { authenticate } from "../../middlewares/auth.middleware.js";
import { requireDatabase } from "../../middlewares/database.middleware.js";
import {
  addPostToCollection,
  createCollection,
  deleteCollection,
  getCollectionPosts,
  getCollections,
  getSavedPostIds,
  getSavedPosts,
  getSavedStatus,
  removePostFromCollection,
  renameCollection,
  savePost,
  unsavePost,
} from "./saved.controller.js";

const router = Router();

router.use(authenticate, requireDatabase);
router.get("/ids", getSavedPostIds);
router.get("/collections", getCollections);
router.post("/collections", createCollection);
router.get("/collections/:collectionId/posts", getCollectionPosts);
router.patch("/collections/:collectionId", renameCollection);
router.delete("/collections/:collectionId", deleteCollection);
router.post("/collections/:collectionId/posts/:postId", addPostToCollection);
router.delete("/collections/:collectionId/posts/:postId", removePostFromCollection);
router.get("/:postId/status", getSavedStatus);
router.get("/", getSavedPosts);
router.post("/:postId", savePost);
router.delete("/:postId", unsavePost);

export default router;
