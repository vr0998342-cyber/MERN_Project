import mongoose from "mongoose";
import Court from "./Court.js";

const reviewSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    court: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Court",
      required: true,
      index: true,
    },
    booking: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Booking",
      default: null,
    },
    rating: {
      type: Number,
      required: [true, "Rating is required"],
      min: [1, "Rating must be between 1 and 5"],
      max: [5, "Rating must be between 1 and 5"],
    },
    comment: {
      type: String,
      required: [true, "Review comment is required"],
      trim: true,
      maxlength: [1000, "Review cannot exceed 1000 characters"],
    },
  },
  { timestamps: true }
);

reviewSchema.index({ user: 1, court: 1 }, { unique: true });

reviewSchema.statics.recalculateCourtRating = async function (courtId) {
  const stats = await this.aggregate([
    { $match: { court: new mongoose.Types.ObjectId(courtId) } },
    {
      $group: {
        _id: "$court",
        avgRating: { $avg: "$rating" },
        totalReviews: { $sum: 1 },
      },
    },
  ]);

  if (stats.length > 0) {
    await Court.findByIdAndUpdate(courtId, {
      averageRating: Math.round(stats[0].avgRating * 10) / 10,
      totalReviews: stats[0].totalReviews,
    });
  } else {
    await Court.findByIdAndUpdate(courtId, {
      averageRating: 0,
      totalReviews: 0,
    });
  }
};

reviewSchema.post("save", async function () {
  await this.constructor.recalculateCourtRating(this.court);
});

reviewSchema.post("findOneAndDelete", async function (doc) {
  if (doc) {
    await doc.constructor.recalculateCourtRating(doc.court);
  }
});

const Review = mongoose.model("Review", reviewSchema);
export default Review;
