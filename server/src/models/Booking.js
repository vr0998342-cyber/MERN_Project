import mongoose from "mongoose";

const bookingSchema = new mongoose.Schema(
  {
    bookingCode: {
      type: String,
      unique: true,
      required: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    sport: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Sport",
      required: true,
      index: true,
    },
    court: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Court",
      required: true,
      index: true,
    },
    date: {
      type: String,
      required: [true, "Booking date is required"],
      match: [/^\d{4}-\d{2}-\d{2}$/, "Date must be in YYYY-MM-DD format"],
      index: true,
    },
    startTime: {
      type: String,
      required: [true, "Start time is required"],
      match: [/^\d{2}:\d{2}$/, "startTime must be in HH:mm format"],
    },
    endTime: {
      type: String,
      required: [true, "End time is required"],
      match: [/^\d{2}:\d{2}$/, "endTime must be in HH:mm format"],
    },
    pricing: {
      basePrice: { type: Number, required: true, min: 0 },
      appliedMultiplier: { type: Number, default: 1, min: 1 },
      convenienceFee: { type: Number, default: 0, min: 0 },
      totalAmount: { type: Number, required: true, min: 0 },
    },
    status: {
      type: String,
      enum: ["pending_payment", "confirmed", "cancelled", "expired", "failed"],
      default: "pending_payment",
      index: true,
    },
    clubApproval: {
      type: String,
      enum: ["approved", "pending", "rejected"],
      default: "approved",
    },
    ownerNotes: {
      type: String,
      trim: true,
      default: "",
    },
    // Locked while status is pending_payment or confirmed to prevent double booking
    holdsSlot: {
      type: Boolean,
      default: true,
    },
    holdExpiresAt: {
      type: Date,
      index: true,
    },
    payment: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Payment",
      default: null,
    },
    cancellation: {
      cancelledAt: { type: Date },
      cancelledBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
      reason: { type: String, trim: true, default: "" },
      refundStatus: {
        type: String,
        enum: ["none", "pending", "processed"],
        default: "none",
      },
    },
  },
  { timestamps: true }
);

// Guarantees at most one active hold or confirmed booking per court + date + startTime
bookingSchema.index(
  { court: 1, date: 1, startTime: 1 },
  {
    unique: true,
    partialFilterExpression: { holdsSlot: true },
  }
);

bookingSchema.index({ user: 1, createdAt: -1 });
bookingSchema.index({ court: 1, date: 1, status: 1 });

const Booking = mongoose.model("Booking", bookingSchema);
export default Booking;
