import { Router } from "express";
import { searchCreators, searchPosts, getExplore } from "./discovery.controller.js";
import { requireDatabase } from "../../middlewares/database.middleware.js";

const router = Router();

router.get("/explore", requireDatabase, getExplore);
router.get("/creators", requireDatabase, searchCreators);
router.get("/posts", requireDatabase, searchPosts);

export default router;
