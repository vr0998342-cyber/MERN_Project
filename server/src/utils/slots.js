import crypto from "crypto";
import Booking from "../models/Booking.js";

export const getLocalDateString = (date = new Date()) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

export const timeToMinutes = (timeStr) => {
  const [h, m] = timeStr.split(":").map(Number);
  return h * 60 + m;
};

export const minutesToTime = (totalMinutes) => {
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
};

export const generateTimeSlots = (openTime, closeTime, durationMinutes = 60) => {
  const startMin = timeToMinutes(openTime);
  const endMin = timeToMinutes(closeTime);
  const slots = [];

  for (let cur = startMin; cur + durationMinutes <= endMin; cur += durationMinutes) {
    slots.push({
      startTime: minutesToTime(cur),
      endTime: minutesToTime(cur + durationMinutes),
    });
  }

  return slots;
};

export const isCourtOpenOnDate = (court, dateStr) => {
  const [y, m, d] = dateStr.split("-").map(Number);
  const dayOfWeek = new Date(y, m - 1, d).getDay();
  const operatingDays = court.operatingDays?.length
    ? court.operatingDays
    : [0, 1, 2, 3, 4, 5, 6];
  return operatingDays.includes(dayOfWeek);
};

export const isSlotUnderMaintenance = (court, dateStr, startTime, endTime) => {
  const slotStart = timeToMinutes(startTime);
  const slotEnd = timeToMinutes(endTime);
  return (court.maintenancePeriods || []).some((period) => {
    if (dateStr < period.startDate || dateStr > period.endDate) return false;
    const mStart = timeToMinutes(period.startTime || "00:00");
    const mEnd = timeToMinutes(period.endTime || "23:59");
    return slotStart < mEnd && slotEnd > mStart;
  });
};

export const calculateSlotPricing = (
  court,
  dateStr,
  startTime,
  convenienceFeePercent = 5
) => {
  const durationHours = (court.slotDurationMinutes || 60) / 60;
  const basePrice = Math.round(court.pricePerHour * durationHours);

  const [y, m, d] = dateStr.split("-").map(Number);
  const dayOfWeek = new Date(y, m - 1, d).getDay();
  const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;

  const weekendMultiplier = isWeekend
    ? court.dynamicPricing?.weekendMultiplier || 1
    : 1;

  let peakMultiplier = 1;
  const slotMin = timeToMinutes(startTime);
  const peakHours = court.dynamicPricing?.peakHours || [];
  for (const peak of peakHours) {
    const pStart = timeToMinutes(peak.startTime);
    const pEnd = timeToMinutes(peak.endTime);
    if (slotMin >= pStart && slotMin < pEnd) {
      peakMultiplier = Math.max(peakMultiplier, peak.multiplier || 1);
    }
  }

  const appliedMultiplier = Math.max(weekendMultiplier, peakMultiplier);
  const slotPrice = Math.round(basePrice * appliedMultiplier);
  const feeRate = Math.max(0, Number(convenienceFeePercent) || 0) / 100;
  const convenienceFee = Math.round(slotPrice * feeRate);
  const totalAmount = slotPrice + convenienceFee;

  return {
    basePrice,
    appliedMultiplier,
    convenienceFee,
    totalAmount,
  };
};

export const expireStaleHolds = async (filter = {}) => {
  await Booking.updateMany(
    {
      ...filter,
      status: "pending_payment",
      holdsSlot: true,
      holdExpiresAt: { $lte: new Date() },
    },
    {
      $set: {
        status: "expired",
        holdsSlot: false,
      },
    }
  );
};

export const isSlotInPast = (dateStr, startTime) => {
  const [y, m, d] = dateStr.split("-").map(Number);
  const [hh, mm] = startTime.split(":").map(Number);
  const slotDateTime = new Date(y, m - 1, d, hh, mm, 0, 0);
  return slotDateTime <= new Date();
};

export const generateBookingCode = () => {
  const datePart = getLocalDateString().replace(/-/g, "");
  const randPart = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `AS-${datePart}-${randPart}`;
};
