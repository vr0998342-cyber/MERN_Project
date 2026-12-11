import express from "express";
import {
  createOrder,
  verifyPayment,
  recordPaymentFailure,
  getMyPayments,
} from "../controllers/paymentController.js";
import { protect } from "../middleware/authMiddleware.js";

const router = express.Router();

router.get("/my-payments", protect, getMyPayments);
router.post("/create-order", protect, createOrder);
router.post("/verify", protect, verifyPayment);
router.post("/failure", protect, recordPaymentFailure);

export default router;
