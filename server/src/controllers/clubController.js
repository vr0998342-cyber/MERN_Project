import mongoose from "mongoose";
import ClubSettings from "../models/ClubSettings.js";
import Sport, { ALLOWED_SPORTS } from "../models/Sport.js";
import Court from "../models/Court.js";
import Review from "../models/Review.js";

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export const getClubInfo = async (req, res, next) => {
  try {
    const settings = await ClubSettings.getSingleton();
    res.status(200).json({
      success: true,
      club: settings,
    });
  } catch (error) {
    next(error);
  }
};

export const getSports = async (req, res, next) => {
  try {
    const filter = { isActive: true, name: { $in: ALLOWED_SPORTS } };

    const [sports, courts] = await Promise.all([
      Sport.find(filter).sort({ displayOrder: 1, name: 1 }),
      Court.find({ isActive: true }).select(
        "sport pricePerHour facilities name surfaceType capacity operatingHours slotDurationMinutes"
      ),
    ]);

    const enriched = sports.map((sport) => {
      const sportCourts = courts.filter(
        (c) => c.sport.toString() === sport._id.toString()
      );
      const minCourtPrice =
        sportCourts.length > 0
          ? Math.min(...sportCourts.map((c) => c.pricePerHour))
          : sport.basePricePerHour;

      return {
        ...sport.toObject(),
        courtCount: sportCourts.length,
        startingPrice: minCourtPrice,
        courtsPreview: sportCourts.map((c) => ({
          _id: c._id,
          name: c.name,
          pricePerHour: c.pricePerHour,
          surfaceType: c.surfaceType,
          capacity: c.capacity,
          operatingHours: c.operatingHours,
          slotDurationMinutes: c.slotDurationMinutes,
        })),
      };
    });

    res.status(200).json({
      success: true,
      sports: enriched,
    });
  } catch (error) {
    next(error);
  }
};

export const getSportById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const query = mongoose.Types.ObjectId.isValid(id)
      ? { _id: id, isActive: true }
      : { slug: id.toLowerCase(), isActive: true };

    const sport = await Sport.findOne(query);
    if (!sport) {
      return res
        .status(404)
        .json({ success: false, message: "Sport not found." });
    }

    const courts = await Court.find({
      sport: sport._id,
      isActive: true,
    }).sort({ pricePerHour: 1 });

    res.status(200).json({
      success: true,
      sport,
      courts,
    });
  } catch (error) {
    next(error);
  }
};

export const getCourts = async (req, res, next) => {
  try {
    const { sport, search, facilities, maxPrice, sort = "price_asc" } = req.query;

    const filter = { isActive: true };

    if (sport && sport !== "All") {
      if (mongoose.Types.ObjectId.isValid(sport)) {
        filter.sport = sport;
      } else {
        const sportDoc = await Sport.findOne({
          slug: sport.toLowerCase(),
          isActive: true,
        });
        if (sportDoc) {
          filter.sport = sportDoc._id;
        } else {
          return res.status(200).json({ success: true, courts: [] });
        }
      }
    }

    if (search && search.trim()) {
      const regex = new RegExp(escapeRegex(search.trim()), "i");
      filter.$or = [{ name: regex }, { description: regex }, { surfaceType: regex }];
    }

    if (maxPrice !== undefined && maxPrice !== "" && !Number.isNaN(Number(maxPrice))) {
      filter.pricePerHour = { $lte: Number(maxPrice) };
    }

    if (facilities && facilities.trim()) {
      const list = facilities
        .split(",")
        .map((f) => f.trim())
        .filter(Boolean);
      if (list.length > 0) {
        filter.facilities = { $all: list };
      }
    }

    const sortOptions = {
      price_asc: { pricePerHour: 1 },
      price_desc: { pricePerHour: -1 },
      rating: { averageRating: -1, totalReviews: -1 },
      newest: { createdAt: -1 },
    };

    const courts = await Court.find(filter)
      .populate("sport", "name slug image isActive")
      .sort(sortOptions[sort] || sortOptions.price_asc);

    const visibleCourts = courts.filter(
      (c) => c.sport && c.sport.isActive && ALLOWED_SPORTS.includes(c.sport.name)
    );

    res.status(200).json({
      success: true,
      courts: visibleCourts,
    });
  } catch (error) {
    next(error);
  }
};

export const getCourtById = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res
        .status(400)
        .json({ success: false, message: "Invalid court ID." });
    }

    const court = await Court.findById(id).populate(
      "sport",
      "name slug description image isActive"
    );
    if (!court) {
      return res
        .status(404)
        .json({ success: false, message: "Court not found." });
    }

    const isOwner = req.user?.role === "owner";
    if ((!court.isActive || !court.sport?.isActive) && !isOwner) {
      return res.status(404).json({
        success: false,
        message: "This facility is currently unavailable.",
      });
    }

    const reviews = await Review.find({ court: court._id })
      .populate("user", "name avatar")
      .sort({ createdAt: -1 })
      .limit(20);

    res.status(200).json({
      success: true,
      court,
      reviews,
    });
  } catch (error) {
    next(error);
  }
};
