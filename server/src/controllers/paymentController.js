import crypto from "crypto";
import mongoose from "mongoose";
import Razorpay from "razorpay";
import Booking from "../models/Booking.js";
import Payment from "../models/Payment.js";
import { expireStaleHolds } from "../utils/slots.js";

const hasLiveRazorpayKeys = () =>
  Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET);

const getSigningSecret = () =>
  process.env.RAZORPAY_KEY_SECRET ||
  process.env.JWT_SECRET ||
  "arenaslot_sandbox_hmac_secret";

const createHmacSignature = (orderId, paymentId) => {
  return crypto
    .createHmac("sha256", getSigningSecret())
    .update(`${orderId}|${paymentId}`)
    .digest("hex");
};

export const createOrder = async (req, res, next) => {
  try {
    const { bookingId } = req.body || {};
    if (!bookingId || !mongoose.Types.ObjectId.isValid(bookingId)) {
      return res
        .status(400)
        .json({ success: false, message: "Valid bookingId is required." });
    }

    await expireStaleHolds({ _id: bookingId });

    const booking = await Booking.findById(bookingId)
      .populate("court", "name")
      .populate("sport", "name");

    if (!booking) {
      return res
        .status(404)
        .json({ success: false, message: "Booking not found." });
    }

    if (booking.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to pay for this booking.",
      });
    }

    if (booking.status === "confirmed") {
      return res.status(400).json({
        success: false,
        message: "This booking is already confirmed.",
      });
    }

    if (booking.status !== "pending_payment") {
      return res.status(400).json({
        success: false,
        message: `Your slot hold has ${booking.status}. Please select a slot again.`,
      });
    }

    const amountInRupees = booking.pricing.totalAmount;
    const amountInPaise = Math.round(amountInRupees * 100);

    let payment = await Payment.findOne({
      booking: booking._id,
      status: "created",
    });

    if (!payment) {
      let razorpayOrderId;

      if (hasLiveRazorpayKeys()) {
        const razorpay = new Razorpay({
          key_id: process.env.RAZORPAY_KEY_ID,
          key_secret: process.env.RAZORPAY_KEY_SECRET,
        });

        const order = await razorpay.orders.create({
          amount: amountInPaise,
          currency: "INR",
          receipt: booking.bookingCode,
          notes: {
            bookingId: booking._id.toString(),
            court: booking.court?.name || "ArenaSlot Court",
          },
        });
        razorpayOrderId = order.id;
      } else {
        razorpayOrderId = `order_demo_${Date.now()}_${Math.random()
          .toString(36)
          .slice(2, 8)}`;
      }

      payment = await Payment.create({
        booking: booking._id,
        user: req.user._id,
        sport: booking.sport._id,
        court: booking.court._id,
        amount: amountInRupees,
        currency: "INR",
        gateway: "razorpay",
        razorpayOrderId,
        status: "created",
      });

      booking.payment = payment._id;
      await booking.save();
    }

    res.status(200).json({
      success: true,
      mode: hasLiveRazorpayKeys() ? "razorpay" : "demo",
      keyId: hasLiveRazorpayKeys() ? process.env.RAZORPAY_KEY_ID : null,
      order: {
        id: payment.razorpayOrderId,
        amount: amountInPaise,
        amountInRupees,
        currency: "INR",
      },
      booking: {
        _id: booking._id,
        bookingCode: booking.bookingCode,
        courtName: booking.court?.name,
        sportName: booking.sport?.name,
        holdExpiresAt: booking.holdExpiresAt,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const verifyPayment = async (req, res, next) => {
  try {
    const {
      bookingId,
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      simulateDemo,
    } = req.body || {};

    if (!bookingId || !mongoose.Types.ObjectId.isValid(bookingId)) {
      return res
        .status(400)
        .json({ success: false, message: "Valid bookingId is required." });
    }

    const booking = await Booking.findById(bookingId);
    if (!booking) {
      return res
        .status(404)
        .json({ success: false, message: "Booking not found." });
    }

    if (booking.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: "Not authorized to verify payment for this booking.",
      });
    }

    if (booking.status === "confirmed") {
      return res.status(200).json({
        success: true,
        message: "Booking is already confirmed.",
        booking,
      });
    }

    if (booking.status !== "pending_payment") {
      return res.status(400).json({
        success: false,
        message: `Booking cannot be confirmed because status is "${booking.status}".`,
      });
    }

    const payment = await Payment.findOne({
      booking: booking._id,
      razorpayOrderId: razorpay_order_id,
    });

    if (!payment) {
      return res.status(404).json({
        success: false,
        message: "Matching payment order not found.",
      });
    }

    let finalPaymentId = razorpay_payment_id;
    let finalSignature = razorpay_signature;

    if (!hasLiveRazorpayKeys() && simulateDemo) {
      finalPaymentId = `pay_demo_${Date.now()}`;
      finalSignature = createHmacSignature(
        payment.razorpayOrderId,
        finalPaymentId
      );
    }

    if (!finalPaymentId || !finalSignature) {
      return res.status(400).json({
        success: false,
        message: "Missing Razorpay payment ID or signature.",
      });
    }

    const expectedSignature = createHmacSignature(
      payment.razorpayOrderId,
      finalPaymentId
    );

    const expectedBuf = Buffer.from(expectedSignature, "utf8");
    const receivedBuf = Buffer.from(String(finalSignature), "utf8");
    const isValid =
      expectedBuf.length === receivedBuf.length &&
      crypto.timingSafeEqual(expectedBuf, receivedBuf);

    if (!isValid) {
      payment.status = "failed";
      payment.failureReason = "Invalid Razorpay payment signature.";
      await payment.save();

      booking.status = "failed";
      booking.holdsSlot = false;
      await booking.save();

      return res.status(400).json({
        success: false,
        message: "Payment verification failed: invalid signature.",
      });
    }

    payment.razorpayPaymentId = finalPaymentId;
    payment.razorpaySignature = finalSignature;
    payment.status = "paid";
    payment.paidAt = new Date();
    await payment.save();

    booking.status = "confirmed";
    booking.holdsSlot = true;
    booking.holdExpiresAt = null;
    booking.payment = payment._id;
    await booking.save();

    res.status(200).json({
      success: true,
      message: "Payment verified and booking confirmed!",
      booking,
      payment: {
        _id: payment._id,
        razorpayOrderId: payment.razorpayOrderId,
        razorpayPaymentId: payment.razorpayPaymentId,
        amount: payment.amount,
        status: payment.status,
        paidAt: payment.paidAt,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const recordPaymentFailure = async (req, res, next) => {
  try {
    const { bookingId, razorpay_order_id, reason } = req.body || {};
    if (!bookingId || !mongoose.Types.ObjectId.isValid(bookingId)) {
      return res
        .status(400)
        .json({ success: false, message: "Valid bookingId is required." });
    }

    const booking = await Booking.findById(bookingId);
    if (!booking) {
      return res
        .status(404)
        .json({ success: false, message: "Booking not found." });
    }

    if (booking.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: "Not authorized.",
      });
    }

    if (booking.status === "pending_payment") {
      booking.status = "failed";
      booking.holdsSlot = false;
      await booking.save();
    }

    if (razorpay_order_id) {
      await Payment.findOneAndUpdate(
        { booking: booking._id, razorpayOrderId: razorpay_order_id },
        {
          status: "failed",
          failureReason: reason?.trim() || "Payment cancelled or failed",
        }
      );
    }

    res.status(200).json({
      success: true,
      message: "Payment failure recorded and slot hold released.",
    });
  } catch (error) {
    next(error);
  }
};

export const getMyPayments = async (req, res, next) => {
  try {
    const payments = await Payment.find({ user: req.user._id })
      .populate("booking", "bookingCode date startTime endTime status")
      .populate("sport", "name")
      .populate("court", "name")
      .sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      payments,
    });
  } catch (error) {
    next(error);
  }
};
