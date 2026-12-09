import { Router } from "express";
import {
  getCreatorPosts,
  getProfile,
  updateProfile,
  updateProfileById,
  uploadAvatar,
} from "./user.controller.js";
import { authenticate, optionalAuthenticate } from "../../middlewares/auth.middleware.js";
import { requireDatabase } from "../../middlewares/database.middleware.js";
import { uploadImage } from "../../middlewares/upload.middleware.js";

const router = Router();

router.get("/:identifier/posts", optionalAuthenticate, requireDatabase, getCreatorPosts);
router.get("/:identifier", optionalAuthenticate, requireDatabase, getProfile);
router.patch("/me", authenticate, requireDatabase, updateProfile);
router.put("/:id", authenticate, requireDatabase, updateProfileById);
router.post("/avatar", authenticate, requireDatabase, uploadImage, uploadAvatar);

export default router;
