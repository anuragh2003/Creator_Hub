import { Router } from "express";
import { getChallenges, getChallenge, submitEntry, voteOnSubmission } from "./challenge.controller.js";
import { authenticate } from "../../middlewares/auth.middleware.js";
import { requireDatabase } from "../../middlewares/database.middleware.js";

const router = Router();

router.get("/", requireDatabase, getChallenges);
router.get("/:challengeId", requireDatabase, getChallenge);
router.post("/:challengeId/submit", authenticate, requireDatabase, submitEntry);
router.post("/submissions/:submissionId/vote", authenticate, requireDatabase, voteOnSubmission);

export default router;
