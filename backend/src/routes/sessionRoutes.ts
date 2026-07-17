import { Router } from "express";
import {
  addEvent,
  createSession,
  endSession,
  getSession,
  listSessions,
} from "../controllers/sessionController";
import { asyncHandler } from "../middleware/asyncHandler";

const router = Router();

router.post("/", asyncHandler(createSession));
router.get("/", asyncHandler(listSessions));
router.get("/:id", asyncHandler(getSession));
router.patch("/:id", asyncHandler(endSession));
router.post("/:id/events", asyncHandler(addEvent));

export default router;
