import express from "express";
import {
  createOrUpdateReview,
  getRecentReviews,
} from "../controllers/reviewController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

router.get("/recent", protect, getRecentReviews);
router.post("/", protect, createOrUpdateReview);

export default router;
