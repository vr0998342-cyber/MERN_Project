import mongoose from "mongoose";
import Review from "../models/Review.js";
import Court from "../models/Court.js";

export const createOrUpdateReview = async (req, res, next) => {
  try {
    const { courtId, bookingId, rating, comment } = req.body || {};

    if (!courtId || !mongoose.Types.ObjectId.isValid(courtId)) {
      return res
        .status(400)
        .json({ success: false, message: "Valid courtId is required." });
    }

    if (bookingId && !mongoose.Types.ObjectId.isValid(bookingId)) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid bookingId." });
    }

    const numericRating = Number(rating);
    if (!numericRating || numericRating < 1 || numericRating > 5) {
      return res.status(400).json({
        success: false,
        message: "Rating must be between 1 and 5.",
      });
    }

    if (!comment || !comment.trim()) {
      return res
        .status(400)
        .json({ success: false, message: "Review comment is required." });
    }

    const court = await Court.findById(courtId);
    if (!court) {
      return res.status(404).json({ success: false, message: "Court not found." });
    }

    let review = await Review.findOne({
      user: req.user._id,
      court: court._id,
    });

    if (review) {
      review.rating = numericRating;
      review.comment = comment.trim();
      if (bookingId) review.booking = bookingId;
      await review.save();
    } else {
      review = await Review.create({
        user: req.user._id,
        court: court._id,
        booking: bookingId || null,
        rating: numericRating,
        comment: comment.trim(),
      });
    }

    const populated = await Review.findById(review._id).populate(
      "user",
      "name avatar"
    );

    res.status(200).json({
      success: true,
      message: "Thank you for your review!",
      review: populated,
    });
  } catch (error) {
    next(error);
  }
};

export const getRecentReviews = async (req, res, next) => {
  try {
    const reviews = await Review.find()
      .populate("user", "name")
      .populate({
        path: "court",
        select: "name sport",
        populate: { path: "sport", select: "name" },
      })
      .sort({ createdAt: -1 })
      .limit(6);

    res.status(200).json({
      success: true,
      reviews,
    });
  } catch (error) {
    next(error);
  }
};
