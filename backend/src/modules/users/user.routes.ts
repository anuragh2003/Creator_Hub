import { Router } from "express";
import { getProfile, updateProfile, updateProfileById, uploadAvatar } from "./user.controller.js";
import { authenticate, optionalAuthenticate } from "../../middlewares/auth.middleware.js";
import { uploadImage } from "../../middlewares/upload.middleware.js";

const router = Router();

router.get("/:identifier", optionalAuthenticate, getProfile);
router.patch("/me", authenticate, updateProfile);
router.put("/:id", authenticate, updateProfileById);
router.post("/avatar", authenticate, uploadImage, uploadAvatar);

export default router;
