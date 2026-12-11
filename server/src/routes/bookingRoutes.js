import express from "express";
import {
  getAvailableSlots,
  createBookingHold,
  getMyBookings,
  getBookingById,
  cancelBooking,
} from "../controllers/bookingController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(protect);

router.get("/availability", getAvailableSlots);
router.post("/hold", createBookingHold);
router.get("/my-bookings", getMyBookings);
router.get("/:id", getBookingById);
router.patch("/:id/cancel", cancelBooking);

export default router;
