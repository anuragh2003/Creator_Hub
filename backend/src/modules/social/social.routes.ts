import { Router } from "express";
import { followUser, unfollowUser, toggleLike, addComment, getComments } from "./social.controller.js";
import { authenticate } from "../../middlewares/auth.middleware.js";
import { requireDatabase } from "../../middlewares/database.middleware.js";

const router = Router();

router.post("/follow/:userId", authenticate, requireDatabase, followUser);
router.delete("/follow/:userId", authenticate, requireDatabase, unfollowUser);
router.post("/like/:postId", authenticate, requireDatabase, toggleLike);
router.post("/comments/:postId", authenticate, requireDatabase, addComment);
router.get("/comments/:postId", requireDatabase, getComments);

export default router;
