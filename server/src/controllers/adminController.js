import mongoose from "mongoose";
import User from "../models/User.js";
import Sport, { ALLOWED_SPORTS } from "../models/Sport.js";
import Court from "../models/Court.js";
import Booking from "../models/Booking.js";
import Payment from "../models/Payment.js";
import ClubSettings from "../models/ClubSettings.js";
import Review from "../models/Review.js";
import {
  getLocalDateString,
  timeToMinutes,
  generateTimeSlots,
  isCourtOpenOnDate,
  isSlotUnderMaintenance,
  isSlotInPast,
  expireStaleHolds,
} from "../utils/slots.js";

const slugify = (text) =>
  text
    .toString()
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)+/g, "");

const validateCourtSchedule = (operatingHours, dynamicPricing) => {
  if (operatingHours?.openTime && operatingHours?.closeTime) {
    if (
      timeToMinutes(operatingHours.openTime) >=
      timeToMinutes(operatingHours.closeTime)
    ) {
      return "Closing time must be later than opening time.";
    }
  }
  if (Array.isArray(dynamicPricing?.peakHours)) {
    for (const peak of dynamicPricing.peakHours) {
      if (!peak.startTime || !peak.endTime) {
        return "Each peak hour window requires start and end times.";
      }
      if (timeToMinutes(peak.startTime) >= timeToMinutes(peak.endTime)) {
        return "Peak hour end time must be later than start time.";
      }
      const mult = Number(peak.multiplier);
      if (Number.isNaN(mult) || mult < 1 || mult > 5) {
        return "Peak hour multiplier must be between 1 and 5.";
      }
    }
  }
  return null;
};

/* ======================== UPLOAD ======================== */
export const uploadClubImages = async (req, res) => {
  if (!req.files || req.files.length === 0) {
    return res.status(400).json({
      success: false,
      message: "Please select at least one image file to upload.",
    });
  }
  const images = req.files.map((file) => `/uploads/club/${file.filename}`);
  res.status(200).json({
    success: true,
    message: `${images.length} image(s) uploaded successfully.`,
    images,
  });
};

/* ======================== DASHBOARD ======================== */
export const getDashboardStats = async (req, res, next) => {
  try {
    const todayStr = getLocalDateString();
    await expireStaleHolds({ date: todayStr });

    const [
      totalBookings,
      todayBookings,
      confirmedBookings,
      totalCustomers,
      activeSports,
      activeCourts,
      paidAgg,
      upcomingReservations,
      recentTransactions,
      todaysSlotBookings,
    ] = await Promise.all([
      Booking.countDocuments(),
      Booking.countDocuments({ date: todayStr, status: "confirmed" }),
      Booking.countDocuments({ status: "confirmed" }),
      User.countDocuments({ role: "customer" }),
      Sport.countDocuments({ isActive: true }),
      Court.find({ isActive: true }).populate("sport", "name isActive"),
      Payment.aggregate([
        { $match: { status: "paid" } },
        { $group: { _id: null, total: { $sum: "$amount" } } },
      ]),
      Booking.find({ date: { $gte: todayStr }, status: "confirmed" })
        .populate("user", "name email phone")
        .populate("sport", "name")
        .populate("court", "name")
        .sort({ date: 1, startTime: 1 })
        .limit(8),
      Payment.find()
        .populate("user", "name email")
        .populate("court", "name")
        .populate("booking", "bookingCode date startTime")
        .sort({ createdAt: -1 })
        .limit(8),
      Booking.find({ date: todayStr, holdsSlot: true }).select(
        "court startTime status"
      ),
    ]);

    // Compute today's available vs occupied slots across active courts
    let totalTodaySlots = 0;
    let occupiedTodaySlots = 0;
    let availableTodaySlots = 0;

    for (const court of activeCourts) {
      if (!court.sport?.isActive || !isCourtOpenOnDate(court, todayStr)) continue;
      const slots = generateTimeSlots(
        court.operatingHours.openTime,
        court.operatingHours.closeTime,
        court.slotDurationMinutes
      );
      const blockedSet = new Set(
        (court.blockedSlots || [])
          .filter((b) => b.date === todayStr)
          .map((b) => b.startTime)
      );
      const courtBookingSet = new Set(
        todaysSlotBookings
          .filter((b) => b.court.toString() === court._id.toString())
          .map((b) => b.startTime)
      );

      for (const s of slots) {
        totalTodaySlots++;
        const isMaint = isSlotUnderMaintenance(
          court,
          todayStr,
          s.startTime,
          s.endTime
        );
        if (
          courtBookingSet.has(s.startTime) ||
          blockedSet.has(s.startTime) ||
          isMaint
        ) {
          occupiedTodaySlots++;
        } else if (!isSlotInPast(todayStr, s.startTime)) {
          availableTodaySlots++;
        }
      }
    }

    // 7-day trend for dashboard chart
    const trendDates = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      trendDates.push(getLocalDateString(d));
    }

    const trendBookings = await Booking.find({
      date: { $in: trendDates },
      status: "confirmed",
    }).select("date pricing.totalAmount");

    const trend = trendDates.map((dStr) => {
      const dayItems = trendBookings.filter((b) => b.date === dStr);
      return {
        date: dStr,
        label: dStr.slice(5),
        bookings: dayItems.length,
        revenue: dayItems.reduce((sum, b) => sum + (b.pricing?.totalAmount || 0), 0),
      };
    });

    res.status(200).json({
      success: true,
      stats: {
        totalBookings,
        todayBookings,
        confirmedBookings,
        totalCustomers,
        activeSports,
        activeCourts: activeCourts.length,
        totalRevenue: paidAgg[0]?.total || 0,
        todaySlots: {
          total: totalTodaySlots,
          occupied: occupiedTodaySlots,
          available: availableTodaySlots,
        },
      },
      upcomingReservations,
      recentTransactions,
      trend,
    });
  } catch (error) {
    next(error);
  }
};

/* ======================== SPORTS MANAGEMENT ======================== */
export const getAllSportsAdmin = async (req, res, next) => {
  try {
    const [sports, courts] = await Promise.all([
      Sport.find({ name: { $in: ALLOWED_SPORTS } }).sort({
        displayOrder: 1,
        name: 1,
      }),
      Court.find().select("sport isActive"),
    ]);

    const enriched = sports.map((s) => {
      const linked = courts.filter(
        (c) => c.sport.toString() === s._id.toString()
      );
      return {
        ...s.toObject(),
        courtCount: linked.length,
        activeCourtCount: linked.filter((c) => c.isActive).length,
      };
    });

    res.status(200).json({
      success: true,
      sports: enriched,
      allowedSports: ALLOWED_SPORTS,
    });
  } catch (error) {
    next(error);
  }
};

export const createSport = async (req, res, next) => {
  try {
    const {
      name,
      description,
      image,
      basePricePerHour,
      isActive,
      displayOrder,
    } = req.body || {};

    if (!name || !name.trim() || !description || !description.trim()) {
      return res.status(400).json({
        success: false,
        message: "Sport name and description are required.",
      });
    }

    const matchedSport = ALLOWED_SPORTS.find(
      (s) => s.toLowerCase() === name.trim().toLowerCase()
    );
    if (!matchedSport) {
      return res.status(400).json({
        success: false,
        message: `Only the five club sports are permitted: ${ALLOWED_SPORTS.join(", ")}.`,
      });
    }

    const slug = slugify(matchedSport);
    const existing = await Sport.findOne({
      $or: [{ slug }, { name: matchedSport }],
    });
    if (existing) {
      return res.status(409).json({
        success: false,
        message: `${matchedSport} already exists in the club.`,
      });
    }

    const sport = await Sport.create({
      name: matchedSport,
      slug,
      description: description.trim(),
      image: image?.trim() || "",
      basePricePerHour: Number(basePricePerHour) || 0,
      isActive: isActive !== undefined ? Boolean(isActive) : true,
      displayOrder: Number(displayOrder) || 0,
    });

    res.status(201).json({
      success: true,
      message: "Sport added successfully.",
      sport,
    });
  } catch (error) {
    next(error);
  }
};

export const updateSport = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: "Invalid sport ID." });
    }

    const sport = await Sport.findById(id);
    if (!sport) {
      return res.status(404).json({ success: false, message: "Sport not found." });
    }

    const body = req.body || {};
    if (body.name !== undefined) {
      const matchedSport = ALLOWED_SPORTS.find(
        (s) => s.toLowerCase() === body.name.trim().toLowerCase()
      );
      if (!matchedSport) {
        return res.status(400).json({
          success: false,
          message: `Sport must be one of: ${ALLOWED_SPORTS.join(", ")}.`,
        });
      }
      sport.name = matchedSport;
      sport.slug = slugify(matchedSport);
    }
    if (body.description !== undefined) sport.description = body.description.trim();
    if (body.image !== undefined) sport.image = body.image.trim();
    if (body.basePricePerHour !== undefined) {
      sport.basePricePerHour = Number(body.basePricePerHour);
    }
    if (body.isActive !== undefined) sport.isActive = Boolean(body.isActive);
    if (body.displayOrder !== undefined) sport.displayOrder = Number(body.displayOrder);

    await sport.save();

    res.status(200).json({
      success: true,
      message: "Sport updated successfully.",
      sport,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Another sport already uses this name.",
      });
    }
    next(error);
  }
};

export const deleteSport = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: "Invalid sport ID." });
    }

    const linkedCourts = await Court.countDocuments({ sport: id });
    if (linkedCourts > 0) {
      const sport = await Sport.findByIdAndUpdate(
        id,
        { isActive: false },
        { new: true }
      );
      if (!sport) {
        return res.status(404).json({ success: false, message: "Sport not found." });
      }
      return res.status(200).json({
        success: true,
        message:
          "Sport has linked courts, so it was deactivated instead of permanently deleted.",
        deactivated: true,
        sport,
      });
    }

    const deleted = await Sport.findByIdAndDelete(id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: "Sport not found." });
    }

    res.status(200).json({
      success: true,
      message: "Sport removed permanently.",
    });
  } catch (error) {
    next(error);
  }
};

/* ======================== COURT & FACILITY MANAGEMENT ======================== */
export const getAllCourtsAdmin = async (req, res, next) => {
  try {
    const courts = await Court.find()
      .populate("sport", "name slug isActive")
      .sort({ createdAt: -1 });
    res.status(200).json({ success: true, courts });
  } catch (error) {
    next(error);
  }
};

export const createCourt = async (req, res, next) => {
  try {
    const body = req.body || {};
    const {
      name,
      sport,
      description,
      surfaceType,
      capacity,
      images,
      facilities,
      operatingHours,
      operatingDays,
      slotDurationMinutes,
      pricePerHour,
      dynamicPricing,
      isActive,
    } = body;

    if (!name || !sport || !description || pricePerHour === undefined) {
      return res.status(400).json({
        success: false,
        message: "Court name, sport, description, and price per hour are required.",
      });
    }

    if (!mongoose.Types.ObjectId.isValid(sport)) {
      return res.status(400).json({ success: false, message: "Invalid sport ID." });
    }

    const sportDoc = await Sport.findById(sport);
    if (!sportDoc || !ALLOWED_SPORTS.includes(sportDoc.name)) {
      return res.status(404).json({
        success: false,
        message: "Selected sport is not one of the five club sports.",
      });
    }

    const hours = {
      openTime: operatingHours?.openTime || "06:00",
      closeTime: operatingHours?.closeTime || "23:00",
    };
    const scheduleErr = validateCourtSchedule(hours, dynamicPricing);
    if (scheduleErr) {
      return res.status(400).json({ success: false, message: scheduleErr });
    }

    const court = await Court.create({
      name: name.trim(),
      sport,
      description: description.trim(),
      surfaceType: surfaceType?.trim() || "",
      capacity: capacity?.trim() || "",
      images: Array.isArray(images) ? images.filter(Boolean) : [],
      facilities: Array.isArray(facilities) ? facilities.filter(Boolean) : [],
      operatingHours: hours,
      operatingDays:
        Array.isArray(operatingDays) && operatingDays.length > 0
          ? operatingDays.map(Number)
          : [0, 1, 2, 3, 4, 5, 6],
      slotDurationMinutes: Number(slotDurationMinutes) || 60,
      pricePerHour: Number(pricePerHour),
      dynamicPricing: {
        weekendMultiplier: Number(dynamicPricing?.weekendMultiplier) || 1.0,
        peakHours: Array.isArray(dynamicPricing?.peakHours)
          ? dynamicPricing.peakHours
          : [],
      },
      isActive: isActive !== undefined ? Boolean(isActive) : true,
    });

    const populated = await Court.findById(court._id).populate(
      "sport",
      "name slug isActive"
    );

    res.status(201).json({
      success: true,
      message: "Court created successfully.",
      court: populated,
    });
  } catch (error) {
    next(error);
  }
};

export const updateCourt = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: "Invalid court ID." });
    }

    const court = await Court.findById(id);
    if (!court) {
      return res.status(404).json({ success: false, message: "Court not found." });
    }

    const body = req.body || {};
    const nextHours = body.operatingHours
      ? {
          openTime: body.operatingHours.openTime ?? court.operatingHours.openTime,
          closeTime: body.operatingHours.closeTime ?? court.operatingHours.closeTime,
        }
      : court.operatingHours;

    const nextDynamic = body.dynamicPricing
      ? {
          weekendMultiplier:
            body.dynamicPricing.weekendMultiplier !== undefined
              ? Number(body.dynamicPricing.weekendMultiplier)
              : court.dynamicPricing?.weekendMultiplier || 1.0,
          peakHours:
            body.dynamicPricing.peakHours !== undefined
              ? body.dynamicPricing.peakHours
              : court.dynamicPricing?.peakHours || [],
        }
      : court.dynamicPricing;

    const scheduleErr = validateCourtSchedule(nextHours, nextDynamic);
    if (scheduleErr) {
      return res.status(400).json({ success: false, message: scheduleErr });
    }

    const fields = [
      "name",
      "sport",
      "description",
      "surfaceType",
      "capacity",
      "images",
      "facilities",
      "operatingDays",
      "slotDurationMinutes",
      "pricePerHour",
      "isActive",
    ];
    fields.forEach((f) => {
      if (body[f] !== undefined) court[f] = body[f];
    });
    if (body.operatingHours !== undefined) court.operatingHours = nextHours;
    if (body.dynamicPricing !== undefined) court.dynamicPricing = nextDynamic;

    await court.save();
    const populated = await Court.findById(court._id).populate(
      "sport",
      "name slug isActive"
    );

    res.status(200).json({
      success: true,
      message: "Court updated successfully.",
      court: populated,
    });
  } catch (error) {
    next(error);
  }
};

export const deleteCourt = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: "Invalid court ID." });
    }

    const todayStr = getLocalDateString();
    const activeBooking = await Booking.findOne({
      court: id,
      date: { $gte: todayStr },
      holdsSlot: true,
    });

    if (activeBooking) {
      return res.status(409).json({
        success: false,
        message:
          "Cannot delete court with upcoming active bookings. Deactivate it instead.",
      });
    }

    const court = await Court.findById(id);
    if (!court) {
      return res.status(404).json({ success: false, message: "Court not found." });
    }

    await Review.deleteMany({ court: court._id });
    await court.deleteOne();

    res.status(200).json({
      success: true,
      message: "Court deleted successfully.",
    });
  } catch (error) {
    next(error);
  }
};

/* ======================== SLOT & MAINTENANCE SCHEDULE ======================== */
export const getSlotSchedule = async (req, res, next) => {
  try {
    const { courtId, view = "daily", date = getLocalDateString() } = req.query;

    if (!courtId || !mongoose.Types.ObjectId.isValid(courtId)) {
      return res
        .status(400)
        .json({ success: false, message: "Valid courtId is required." });
    }

    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return res
        .status(400)
        .json({ success: false, message: "Date must be YYYY-MM-DD." });
    }

    const court = await Court.findById(courtId).populate("sport", "name");
    if (!court) {
      return res.status(404).json({ success: false, message: "Court not found." });
    }

    const [y, m, d] = date.split("-").map(Number);
    const dates = [];

    if (view === "monthly") {
      const daysInMonth = new Date(y, m, 0).getDate();
      for (let dayNum = 1; dayNum <= daysInMonth; dayNum++) {
        dates.push(getLocalDateString(new Date(y, m - 1, dayNum)));
      }
    } else if (view === "weekly") {
      for (let i = 0; i < 7; i++) {
        dates.push(getLocalDateString(new Date(y, m - 1, d + i)));
      }
    } else {
      dates.push(date);
    }

    await expireStaleHolds({ court: court._id, date: { $in: dates } });

    const bookings = await Booking.find({
      court: court._id,
      date: { $in: dates },
      holdsSlot: true,
    })
      .populate("user", "name email phone")
      .select("date startTime endTime status bookingCode user pricing");

    const rawSlots = generateTimeSlots(
      court.operatingHours.openTime,
      court.operatingHours.closeTime,
      court.slotDurationMinutes
    );

    const schedule = dates.map((dStr) => {
      const closedDay = !isCourtOpenOnDate(court, dStr);
      const dayBookings = bookings.filter((b) => b.date === dStr);
      const bookingMap = new Map(dayBookings.map((b) => [b.startTime, b]));
      const blockedSet = new Set(
        (court.blockedSlots || [])
          .filter((b) => b.date === dStr)
          .map((b) => b.startTime)
      );

      const slots = closedDay
        ? []
        : rawSlots.map((slot) => {
            const booking = bookingMap.get(slot.startTime);
            const isMaint = isSlotUnderMaintenance(
              court,
              dStr,
              slot.startTime,
              slot.endTime
            );
            let status = "available";
            if (isMaint) status = "maintenance";
            else if (blockedSet.has(slot.startTime)) status = "blocked";
            else if (booking) status = booking.status === "confirmed" ? "booked" : "held";
            else if (isSlotInPast(dStr, slot.startTime)) status = "past";

            return {
              startTime: slot.startTime,
              endTime: slot.endTime,
              status,
              booking: booking || null,
            };
          });

      return {
        date: dStr,
        closedDay,
        totalSlots: slots.length,
        bookedCount: slots.filter((s) => s.status === "booked").length,
        blockedCount: slots.filter(
          (s) => s.status === "blocked" || s.status === "maintenance"
        ).length,
        availableCount: slots.filter((s) => s.status === "available").length,
        slots: view === "monthly" ? undefined : slots,
      };
    });

    res.status(200).json({
      success: true,
      view,
      court,
      schedule,
    });
  } catch (error) {
    next(error);
  }
};

export const toggleBlockedSlot = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { date, startTime, reason } = req.body || {};

    if (
      !mongoose.Types.ObjectId.isValid(id) ||
      !date ||
      !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
      !startTime ||
      !/^\d{2}:\d{2}$/.test(startTime)
    ) {
      return res.status(400).json({
        success: false,
        message: "Valid court ID, date (YYYY-MM-DD), and startTime (HH:mm) are required.",
      });
    }

    const court = await Court.findById(id);
    if (!court) {
      return res.status(404).json({ success: false, message: "Court not found." });
    }

    const existingIdx = (court.blockedSlots || []).findIndex(
      (s) => s.date === date && s.startTime === startTime
    );

    if (existingIdx >= 0) {
      court.blockedSlots.splice(existingIdx, 1);
      await court.save();
      return res.status(200).json({
        success: true,
        message: "Slot unblocked.",
        blockedSlots: court.blockedSlots,
      });
    }

    await expireStaleHolds({ court: court._id, date, startTime });

    const activeBooking = await Booking.findOne({
      court: court._id,
      date,
      startTime,
      holdsSlot: true,
    });

    if (activeBooking) {
      return res.status(409).json({
        success: false,
        message:
          activeBooking.status === "confirmed"
            ? "Cannot block a slot that already has a confirmed booking."
            : "Cannot block a slot while a customer is completing checkout.",
      });
    }

    court.blockedSlots.push({
      date,
      startTime,
      reason: reason?.trim() || "Blocked by club management",
    });
    await court.save();

    res.status(200).json({
      success: true,
      message: "Slot blocked successfully.",
      blockedSlots: court.blockedSlots,
    });
  } catch (error) {
    next(error);
  }
};

export const addMaintenancePeriod = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { startDate, endDate, startTime = "00:00", endTime = "23:59", reason } =
      req.body || {};

    if (
      !mongoose.Types.ObjectId.isValid(id) ||
      !startDate ||
      !endDate ||
      !/^\d{4}-\d{2}-\d{2}$/.test(startDate) ||
      !/^\d{4}-\d{2}-\d{2}$/.test(endDate)
    ) {
      return res.status(400).json({
        success: false,
        message: "Valid court ID, startDate, and endDate (YYYY-MM-DD) are required.",
      });
    }

    if (startDate > endDate) {
      return res.status(400).json({
        success: false,
        message: "End date cannot be earlier than start date.",
      });
    }

    if (timeToMinutes(startTime) >= timeToMinutes(endTime)) {
      return res.status(400).json({
        success: false,
        message: "Maintenance end time must be later than start time.",
      });
    }

    const court = await Court.findById(id);
    if (!court) {
      return res.status(404).json({ success: false, message: "Court not found." });
    }

    court.maintenancePeriods.push({
      startDate,
      endDate,
      startTime,
      endTime,
      reason: reason?.trim() || "Scheduled maintenance",
    });
    await court.save();

    res.status(201).json({
      success: true,
      message: "Maintenance period scheduled.",
      maintenancePeriods: court.maintenancePeriods,
    });
  } catch (error) {
    next(error);
  }
};

export const removeMaintenancePeriod = async (req, res, next) => {
  try {
    const { id, periodId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: "Invalid court ID." });
    }

    const court = await Court.findById(id);
    if (!court) {
      return res.status(404).json({ success: false, message: "Court not found." });
    }

    court.maintenancePeriods = court.maintenancePeriods.filter(
      (p) => p._id.toString() !== periodId
    );
    await court.save();

    res.status(200).json({
      success: true,
      message: "Maintenance period removed.",
      maintenancePeriods: court.maintenancePeriods,
    });
  } catch (error) {
    next(error);
  }
};

/* ======================== BOOKING MANAGEMENT ======================== */
export const getAllBookingsAdmin = async (req, res, next) => {
  try {
    await expireStaleHolds();
    const { date, sportId, courtId, status, search } = req.query;

    const filter = {};
    if (date) filter.date = date;
    if (sportId && mongoose.Types.ObjectId.isValid(sportId)) filter.sport = sportId;
    if (courtId && mongoose.Types.ObjectId.isValid(courtId)) filter.court = courtId;
    if (
      status &&
      ["pending_payment", "confirmed", "cancelled", "expired", "failed"].includes(
        status
      )
    ) {
      filter.status = status;
    }

    let bookings = await Booking.find(filter)
      .populate("user", "name email phone")
      .populate("sport", "name")
      .populate("court", "name")
      .populate("payment", "status razorpayPaymentId razorpayOrderId amount paidAt")
      .sort({ createdAt: -1 })
      .limit(200);

    if (search && search.trim()) {
      const q = search.trim().toLowerCase();
      bookings = bookings.filter(
        (b) =>
          b.bookingCode.toLowerCase().includes(q) ||
          b.user?.name?.toLowerCase().includes(q) ||
          b.user?.email?.toLowerCase().includes(q) ||
          b.court?.name?.toLowerCase().includes(q)
      );
    }

    res.status(200).json({ success: true, bookings });
  } catch (error) {
    next(error);
  }
};

export const updateBookingAdmin = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { clubApproval, ownerNotes, action, reason } = req.body || {};

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: "Invalid booking ID." });
    }

    const booking = await Booking.findById(id);
    if (!booking) {
      return res.status(404).json({ success: false, message: "Booking not found." });
    }

    if (action === "cancel") {
      if (!["pending_payment", "confirmed"].includes(booking.status)) {
        return res.status(400).json({
          success: false,
          message: `Cannot cancel booking with status "${booking.status}".`,
        });
      }
      const wasConfirmed = booking.status === "confirmed";
      booking.status = "cancelled";
      booking.holdsSlot = false;
      booking.clubApproval = "rejected";
      booking.cancellation = {
        cancelledAt: new Date(),
        cancelledBy: req.user._id,
        reason: reason?.trim() || "Cancelled by club management",
        refundStatus: wasConfirmed ? "processed" : "none",
      };
      if (wasConfirmed && booking.payment) {
        await Payment.findByIdAndUpdate(booking.payment, {
          status: "refunded",
          refundedAt: new Date(),
        });
      }
    }

    if (clubApproval && ["approved", "pending", "rejected"].includes(clubApproval)) {
      booking.clubApproval = clubApproval;
    }

    if (ownerNotes !== undefined) {
      booking.ownerNotes = ownerNotes.trim();
    }

    await booking.save();

    const populated = await Booking.findById(booking._id)
      .populate("user", "name email phone")
      .populate("sport", "name")
      .populate("court", "name")
      .populate("payment", "status razorpayPaymentId amount paidAt");

    res.status(200).json({
      success: true,
      message: "Booking updated.",
      booking: populated,
    });
  } catch (error) {
    next(error);
  }
};

/* ======================== CUSTOMER MANAGEMENT ======================== */
export const getAllCustomersAdmin = async (req, res, next) => {
  try {
    const { search } = req.query;
    const filter = { role: "customer" };

    if (search && search.trim()) {
      const regex = new RegExp(search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
      filter.$or = [{ name: regex }, { email: regex }, { phone: regex }];
    }

    const [customers, bookingStats] = await Promise.all([
      User.find(filter).select("-password").sort({ createdAt: -1 }),
      Booking.aggregate([
        { $match: { status: "confirmed" } },
        {
          $group: {
            _id: "$user",
            totalBookings: { $sum: 1 },
            totalSpent: { $sum: "$pricing.totalAmount" },
            lastBookingDate: { $max: "$date" },
          },
        },
      ]),
    ]);

    const statMap = new Map(bookingStats.map((s) => [s._id.toString(), s]));
    const enriched = customers.map((c) => {
      const st = statMap.get(c._id.toString());
      return {
        ...c.toObject(),
        totalBookings: st?.totalBookings || 0,
        totalSpent: st?.totalSpent || 0,
        lastBookingDate: st?.lastBookingDate || null,
      };
    });

    res.status(200).json({ success: true, customers: enriched });
  } catch (error) {
    next(error);
  }
};

export const getCustomerHistoryAdmin = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: "Invalid customer ID." });
    }

    const [customer, bookings] = await Promise.all([
      User.findOne({ _id: id, role: "customer" }).select("-password"),
      Booking.find({ user: id })
        .populate("sport", "name")
        .populate("court", "name")
        .populate("payment", "status amount razorpayPaymentId")
        .sort({ createdAt: -1 }),
    ]);

    if (!customer) {
      return res.status(404).json({ success: false, message: "Customer not found." });
    }

    res.status(200).json({ success: true, customer, bookings });
  } catch (error) {
    next(error);
  }
};

export const toggleCustomerStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({ success: false, message: "Invalid user ID." });
    }

    const user = await User.findOne({ _id: id, role: "customer" }).select("-password");
    if (!user) {
      return res.status(404).json({ success: false, message: "Customer not found." });
    }

    user.isActive = !user.isActive;
    await user.save();

    res.status(200).json({
      success: true,
      message: `Customer account ${user.isActive ? "activated" : "blocked"}.`,
      customer: user,
    });
  } catch (error) {
    next(error);
  }
};

/* ======================== PAYMENT MANAGEMENT & REPORTS ======================== */
export const getAllPaymentsAdmin = async (req, res, next) => {
  try {
    const { status, dateFrom, dateTo, search } = req.query;
    const filter = {};

    if (status && ["created", "paid", "failed", "refunded"].includes(status)) {
      filter.status = status;
    }

    if (dateFrom || dateTo) {
      filter.createdAt = {};
      if (dateFrom) filter.createdAt.$gte = new Date(`${dateFrom}T00:00:00.000Z`);
      if (dateTo) filter.createdAt.$lte = new Date(`${dateTo}T23:59:59.999Z`);
    }

    let payments = await Payment.find(filter)
      .populate("user", "name email phone")
      .populate("sport", "name")
      .populate("court", "name")
      .populate("booking", "bookingCode date startTime endTime status")
      .sort({ createdAt: -1 })
      .limit(300);

    if (search && search.trim()) {
      const q = search.trim().toLowerCase();
      payments = payments.filter(
        (p) =>
          p.razorpayOrderId?.toLowerCase().includes(q) ||
          p.razorpayPaymentId?.toLowerCase().includes(q) ||
          p.booking?.bookingCode?.toLowerCase().includes(q) ||
          p.user?.name?.toLowerCase().includes(q) ||
          p.user?.email?.toLowerCase().includes(q)
      );
    }

    const summary = {
      totalPaidAmount: payments
        .filter((p) => p.status === "paid")
        .reduce((sum, p) => sum + p.amount, 0),
      totalRefundedAmount: payments
        .filter((p) => p.status === "refunded")
        .reduce((sum, p) => sum + p.amount, 0),
      paidCount: payments.filter((p) => p.status === "paid").length,
      failedCount: payments.filter((p) => p.status === "failed").length,
      refundedCount: payments.filter((p) => p.status === "refunded").length,
    };

    res.status(200).json({ success: true, payments, summary });
  } catch (error) {
    next(error);
  }
};

/* ======================== CLUB SETTINGS ======================== */
export const getClubSettingsAdmin = async (req, res, next) => {
  try {
    const settings = await ClubSettings.getSingleton();
    res.status(200).json({ success: true, settings });
  } catch (error) {
    next(error);
  }
};

export const updateClubSettingsAdmin = async (req, res, next) => {
  try {
    const settings = await ClubSettings.getSingleton();
    const body = req.body || {};

    if (body.openingHours?.openTime && body.openingHours?.closeTime) {
      if (
        timeToMinutes(body.openingHours.openTime) >=
        timeToMinutes(body.openingHours.closeTime)
      ) {
        return res.status(400).json({
          success: false,
          message: "Club closing time must be later than opening time.",
        });
      }
    }

    const fields = [
      "clubName",
      "tagline",
      "description",
      "logo",
      "heroImage",
      "contact",
      "openingHours",
      "defaultSlotDurationMinutes",
      "convenienceFeePercent",
      "cancellationPolicyHours",
      "announcement",
    ];

    fields.forEach((f) => {
      if (body[f] !== undefined) {
        settings[f] = body[f];
      }
    });

    await settings.save();

    res.status(200).json({
      success: true,
      message: "Club settings updated successfully.",
      settings,
    });
  } catch (error) {
    next(error);
  }
};
