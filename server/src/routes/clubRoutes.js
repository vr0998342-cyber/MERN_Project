import express from "express";
import {
  getClubInfo,
  getSports,
  getSportById,
  getCourts,
  getCourtById,
} from "../controllers/clubController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

// Club branding is needed on login/register header; all arena/court data requires authentication
router.get("/info", getClubInfo);
router.get("/sports", protect, getSports);
router.get("/sports/:id", protect, getSportById);
router.get("/courts", protect, getCourts);
router.get("/courts/:id", protect, getCourtById);

export default router;
