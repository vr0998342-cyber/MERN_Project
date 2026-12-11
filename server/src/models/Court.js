import mongoose from "mongoose";

const peakHourSchema = new mongoose.Schema(
  {
    startTime: {
      type: String,
      required: true,
      match: [/^\d{2}:\d{2}$/, "Time must be in HH:mm format"],
    },
    endTime: {
      type: String,
      required: true,
      match: [/^\d{2}:\d{2}$/, "Time must be in HH:mm format"],
    },
    multiplier: {
      type: Number,
      required: true,
      min: [1, "Multiplier must be at least 1"],
      max: [5, "Multiplier cannot exceed 5"],
    },
  },
  { _id: false }
);

const blockedSlotSchema = new mongoose.Schema(
  {
    date: {
      type: String,
      required: true,
      match: [/^\d{4}-\d{2}-\d{2}$/, "Date must be in YYYY-MM-DD format"],
    },
    startTime: {
      type: String,
      required: true,
      match: [/^\d{2}:\d{2}$/, "Time must be in HH:mm format"],
    },
    reason: {
      type: String,
      trim: true,
      default: "Blocked by club management",
    },
  },
  { _id: false }
);

const maintenancePeriodSchema = new mongoose.Schema(
  {
    startDate: {
      type: String,
      required: true,
      match: [/^\d{4}-\d{2}-\d{2}$/, "startDate must be in YYYY-MM-DD format"],
    },
    endDate: {
      type: String,
      required: true,
      match: [/^\d{4}-\d{2}-\d{2}$/, "endDate must be in YYYY-MM-DD format"],
    },
    startTime: {
      type: String,
      default: "00:00",
      match: [/^\d{2}:\d{2}$/, "startTime must be in HH:mm format"],
    },
    endTime: {
      type: String,
      default: "23:59",
      match: [/^\d{2}:\d{2}$/, "endTime must be in HH:mm format"],
    },
    reason: {
      type: String,
      trim: true,
      default: "Scheduled maintenance",
    },
  },
  { timestamps: true }
);

const courtSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Court / facility name is required"],
      trim: true,
      minlength: [2, "Court name must be at least 2 characters"],
      maxlength: [120, "Court name cannot exceed 120 characters"],
    },
    sport: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Sport",
      required: [true, "Assigned sport is required"],
      index: true,
    },
    description: {
      type: String,
      required: [true, "Description is required"],
      trim: true,
      maxlength: [1500, "Description cannot exceed 1500 characters"],
    },
    surfaceType: {
      type: String,
      trim: true,
      default: "",
    },
    capacity: {
      type: String,
      trim: true,
      default: "",
    },
    images: {
      type: [String],
      default: [],
    },
    facilities: {
      type: [String],
      default: [],
    },
    operatingHours: {
      openTime: {
        type: String,
        required: true,
        default: "06:00",
        match: [/^\d{2}:\d{2}$/, "openTime must be in HH:mm format"],
      },
      closeTime: {
        type: String,
        required: true,
        default: "23:00",
        match: [/^\d{2}:\d{2}$/, "closeTime must be in HH:mm format"],
      },
    },
    // 0 = Sunday ... 6 = Saturday
    operatingDays: {
      type: [Number],
      default: [0, 1, 2, 3, 4, 5, 6],
      validate: {
        validator: (arr) =>
          Array.isArray(arr) &&
          arr.length > 0 &&
          arr.every((d) => Number.isInteger(d) && d >= 0 && d <= 6),
        message: "Select at least one operating day (0-6)",
      },
    },
    slotDurationMinutes: {
      type: Number,
      default: 60,
      enum: [30, 60, 90, 120],
    },
    pricePerHour: {
      type: Number,
      required: [true, "Price per hour is required"],
      min: [0, "Price cannot be negative"],
    },
    dynamicPricing: {
      weekendMultiplier: {
        type: Number,
        default: 1.0,
        min: [1.0, "Weekend multiplier must be at least 1.0"],
        max: [5.0, "Weekend multiplier cannot exceed 5.0"],
      },
      peakHours: {
        type: [peakHourSchema],
        default: [],
      },
    },
    blockedSlots: {
      type: [blockedSlotSchema],
      default: [],
    },
    maintenancePeriods: {
      type: [maintenancePeriodSchema],
      default: [],
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
    averageRating: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },
    totalReviews: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  { timestamps: true }
);

courtSchema.index({ sport: 1, isActive: 1 });
courtSchema.index({ pricePerHour: 1 });

const Court = mongoose.model("Court", courtSchema);
export default Court;
