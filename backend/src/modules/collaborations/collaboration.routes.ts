import { Router } from "express";
import { createProject, getProjects, getProject } from "./collaboration.controller.js";
import { authenticate } from "../../middlewares/auth.middleware.js";
import { requireDatabase } from "../../middlewares/database.middleware.js";

const router = Router();

router.get("/", requireDatabase, getProjects);
router.get("/:projectId", requireDatabase, getProject);
router.post("/", authenticate, requireDatabase, createProject);

export default router;
