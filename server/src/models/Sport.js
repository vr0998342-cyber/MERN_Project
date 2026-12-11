import mongoose from "mongoose";

export const ALLOWED_SPORTS = [
  "Football",
  "Badminton",
  "Table Tennis",
  "Swimming",
  "Cricket",
];

export const ALLOWED_SPORT_SLUGS = [
  "football",
  "badminton",
  "table-tennis",
  "swimming",
  "cricket",
];

const sportSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Sport name is required"],
      unique: true,
      trim: true,
      enum: {
        values: ALLOWED_SPORTS,
        message: `Sport must be one of: ${ALLOWED_SPORTS.join(", ")}`,
      },
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      enum: ALLOWED_SPORT_SLUGS,
    },
    description: {
      type: String,
      required: [true, "Sport description is required"],
      trim: true,
      maxlength: [1000, "Description cannot exceed 1000 characters"],
    },
    image: {
      type: String,
      default: "",
    },
    basePricePerHour: {
      type: Number,
      required: [true, "Base price per hour is required"],
      min: [0, "Price cannot be negative"],
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
    displayOrder: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

const Sport = mongoose.model("Sport", sportSchema);
export default Sport;
