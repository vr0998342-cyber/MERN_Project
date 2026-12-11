import mongoose from "mongoose";
import Court from "../models/Court.js";
import Booking from "../models/Booking.js";
import Payment from "../models/Payment.js";
import ClubSettings from "../models/ClubSettings.js";
import {
  generateTimeSlots,
  calculateSlotPricing,
  expireStaleHolds,
  isSlotInPast,
  isCourtOpenOnDate,
  isSlotUnderMaintenance,
  generateBookingCode,
} from "../utils/slots.js";

const HOLD_DURATION_MINUTES = 10;

export const getAvailableSlots = async (req, res, next) => {
  try {
    const { courtId, date } = req.query;

    if (!courtId || !date || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return res.status(400).json({
        success: false,
        message: "Valid courtId and date (YYYY-MM-DD) are required.",
      });
    }

    if (!mongoose.Types.ObjectId.isValid(courtId)) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid court ID." });
    }

    const [court, settings] = await Promise.all([
      Court.findById(courtId).populate("sport", "name isActive"),
      ClubSettings.getSingleton(),
    ]);

    if (!court || !court.isActive || !court.sport?.isActive) {
      return res.status(404).json({
        success: false,
        message: "Court is currently unavailable.",
      });
    }

    if (!isCourtOpenOnDate(court, date)) {
      return res.status(200).json({
        success: true,
        date,
        courtId: court._id,
        closedDay: true,
        slots: [],
      });
    }

    await expireStaleHolds({ court: court._id, date });

    const activeBookings = await Booking.find({
      court: court._id,
      date,
      holdsSlot: true,
    }).select("startTime status user holdExpiresAt");

    const bookingMap = new Map(activeBookings.map((b) => [b.startTime, b]));

    const blockedSet = new Set(
      (court.blockedSlots || [])
        .filter((s) => s.date === date)
        .map((s) => s.startTime)
    );

    const rawSlots = generateTimeSlots(
      court.operatingHours.openTime,
      court.operatingHours.closeTime,
      court.slotDurationMinutes
    );

    const feePercent = settings.convenienceFeePercent ?? 5;

    const slots = rawSlots.map((slot) => {
      const existing = bookingMap.get(slot.startTime);
      const pricing = calculateSlotPricing(
        court,
        date,
        slot.startTime,
        feePercent
      );

      let availability = "available";
      if (isSlotInPast(date, slot.startTime)) {
        availability = "past";
      } else if (
        isSlotUnderMaintenance(court, date, slot.startTime, slot.endTime)
      ) {
        availability = "maintenance";
      } else if (blockedSet.has(slot.startTime)) {
        availability = "blocked";
      } else if (existing) {
        availability = existing.status === "confirmed" ? "booked" : "held";
      }

      return {
        startTime: slot.startTime,
        endTime: slot.endTime,
        availability,
        pricing,
      };
    });

    res.status(200).json({
      success: true,
      date,
      courtId: court._id,
      closedDay: false,
      slots,
    });
  } catch (error) {
    next(error);
  }
};

export const createBookingHold = async (req, res, next) => {
  try {
    const { courtId, date, startTime } = req.body || {};

    if (!courtId || !date || !startTime) {
      return res.status(400).json({
        success: false,
        message: "courtId, date, and startTime are required.",
      });
    }

    if (!mongoose.Types.ObjectId.isValid(courtId)) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid court ID." });
    }

    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}$/.test(startTime)) {
      return res.status(400).json({
        success: false,
        message: "Invalid date or startTime format.",
      });
    }

    const [court, settings] = await Promise.all([
      Court.findById(courtId).populate("sport", "name isActive"),
      ClubSettings.getSingleton(),
    ]);

    if (!court || !court.isActive || !court.sport?.isActive) {
      return res.status(404).json({
        success: false,
        message: "Court is currently unavailable for booking.",
      });
    }

    if (!isCourtOpenOnDate(court, date)) {
      return res.status(400).json({
        success: false,
        message: "This court is closed on the selected day.",
      });
    }

    const validSlots = generateTimeSlots(
      court.operatingHours.openTime,
      court.operatingHours.closeTime,
      court.slotDurationMinutes
    );
    const matchingSlot = validSlots.find((s) => s.startTime === startTime);
    if (!matchingSlot) {
      return res.status(400).json({
        success: false,
        message: "Selected time slot is outside operating hours.",
      });
    }

    if (isSlotInPast(date, startTime)) {
      return res.status(400).json({
        success: false,
        message: "Cannot book a time slot in the past.",
      });
    }

    if (
      isSlotUnderMaintenance(
        court,
        date,
        matchingSlot.startTime,
        matchingSlot.endTime
      )
    ) {
      return res.status(409).json({
        success: false,
        message: "This slot falls inside a scheduled maintenance period.",
      });
    }

    const isBlocked = (court.blockedSlots || []).some(
      (b) => b.date === date && b.startTime === startTime
    );
    if (isBlocked) {
      return res.status(409).json({
        success: false,
        message: "This slot is currently blocked by club management.",
      });
    }

    await expireStaleHolds({ court: court._id, date, startTime });

    const pricing = calculateSlotPricing(
      court,
      date,
      startTime,
      settings.convenienceFeePercent ?? 5
    );
    const holdExpiresAt = new Date(
      Date.now() + HOLD_DURATION_MINUTES * 60 * 1000
    );

    const booking = await Booking.create({
      bookingCode: generateBookingCode(),
      user: req.user._id,
      sport: court.sport._id,
      court: court._id,
      date,
      startTime: matchingSlot.startTime,
      endTime: matchingSlot.endTime,
      pricing,
      status: "pending_payment",
      clubApproval: "approved",
      holdsSlot: true,
      holdExpiresAt,
    });

    res.status(201).json({
      success: true,
      message: "Slot held for 10 minutes. Complete payment to confirm.",
      booking,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message:
          "This slot was just reserved or booked by another member. Please choose another slot.",
      });
    }
    next(error);
  }
};

export const getMyBookings = async (req, res, next) => {
  try {
    await expireStaleHolds({ user: req.user._id });

    const [bookings, settings] = await Promise.all([
      Booking.find({ user: req.user._id })
        .populate("sport", "name image")
        .populate("court", "name surfaceType images")
        .populate("payment", "status razorpayPaymentId amount paidAt")
        .sort({ createdAt: -1 }),
      ClubSettings.getSingleton(),
    ]);

    res.status(200).json({
      success: true,
      bookings,
      cancellationPolicyHours: settings.cancellationPolicyHours ?? 6,
    });
  } catch (error) {
    next(error);
  }
};

export const getBookingById = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid booking ID." });
    }

    await expireStaleHolds({ _id: id });

    const booking = await Booking.findById(id)
      .populate("sport", "name image")
      .populate("court", "name surfaceType images")
      .populate("payment", "status razorpayOrderId razorpayPaymentId amount paidAt")
      .populate("user", "name email phone");

    if (!booking) {
      return res
        .status(404)
        .json({ success: false, message: "Booking not found." });
    }

    const isBookingUser =
      booking.user?._id?.toString() === req.user._id.toString();
    const isOwner = req.user.role === "owner";

    if (!isBookingUser && !isOwner) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to access this booking.",
      });
    }

    res.status(200).json({
      success: true,
      booking,
    });
  } catch (error) {
    next(error);
  }
};

export const cancelBooking = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { reason } = req.body || {};

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid booking ID." });
    }

    const [booking, settings] = await Promise.all([
      Booking.findById(id),
      ClubSettings.getSingleton(),
    ]);

    if (!booking) {
      return res
        .status(404)
        .json({ success: false, message: "Booking not found." });
    }

    const isBookingUser = booking.user.toString() === req.user._id.toString();
    const isOwner = req.user.role === "owner";
    if (!isBookingUser && !isOwner) {
      return res.status(403).json({
        success: false,
        message: "Not authorized to cancel this booking.",
      });
    }

    if (!["pending_payment", "confirmed"].includes(booking.status)) {
      return res.status(400).json({
        success: false,
        message: `Cannot cancel a booking with status "${booking.status}".`,
      });
    }

    if (booking.status === "confirmed" && !isOwner) {
      const [y, m, d] = booking.date.split("-").map(Number);
      const [hh, mm] = booking.startTime.split(":").map(Number);
      const slotStart = new Date(y, m - 1, d, hh, mm, 0, 0);
      const hoursLeft = (slotStart - new Date()) / (1000 * 60 * 60);
      const policyHours = settings.cancellationPolicyHours ?? 6;

      if (hoursLeft < policyHours) {
        return res.status(400).json({
          success: false,
          message: `Cancellation is only allowed at least ${policyHours} hour(s) before the slot start time.`,
        });
      }
    }

    const wasConfirmed = booking.status === "confirmed";
    booking.status = "cancelled";
    booking.holdsSlot = false;
    booking.cancellation = {
      cancelledAt: new Date(),
      cancelledBy: req.user._id,
      reason: reason?.trim() || (isOwner ? "Cancelled by club management" : "Cancelled by customer"),
      refundStatus: wasConfirmed ? "processed" : "none",
    };
    await booking.save();

    if (wasConfirmed && booking.payment) {
      await Payment.findByIdAndUpdate(booking.payment, {
        status: "refunded",
        refundedAt: new Date(),
      });
    }

    res.status(200).json({
      success: true,
      message: wasConfirmed
        ? "Booking cancelled and refund initiated."
        : "Slot hold released.",
      booking,
    });
  } catch (error) {
    next(error);
  }
};
