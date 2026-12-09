import { Router } from "express";
import {
  register,
  login,
  getMe,
  logout,
  forgotPassword,
  resetPassword,
  changePassword,
} from "./auth.controller.js";
import { authenticate } from "../../middlewares/auth.middleware.js";
import { requireDatabase } from "../../middlewares/database.middleware.js";

const router = Router();

router.post("/register", requireDatabase, register);
router.post("/login", requireDatabase, login);
router.get("/me", authenticate, requireDatabase, getMe);
router.post("/logout", logout);
router.post("/forgot-password", requireDatabase, forgotPassword);
router.post("/reset-password", requireDatabase, resetPassword);
router.post("/change-password", authenticate, requireDatabase, changePassword);

export default router;
