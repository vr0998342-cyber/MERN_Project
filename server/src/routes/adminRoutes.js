import express from "express";
import {
  uploadClubImages,
  getDashboardStats,
  getAllSportsAdmin,
  createSport,
  updateSport,
  deleteSport,
  getAllCourtsAdmin,
  createCourt,
  updateCourt,
  deleteCourt,
  getSlotSchedule,
  toggleBlockedSlot,
  addMaintenancePeriod,
  removeMaintenancePeriod,
  getAllBookingsAdmin,
  updateBookingAdmin,
  getAllCustomersAdmin,
  getCustomerHistoryAdmin,
  toggleCustomerStatus,
  getAllPaymentsAdmin,
  getClubSettingsAdmin,
  updateClubSettingsAdmin,
} from "../controllers/adminController.js";
import { protect, authorize } from "../middleware/authMiddleware.js";
import { uploadClubMedia } from "../middleware/uploadMiddleware.js";

const router = express.Router();

// Single-owner authentication guard for entire Admin Portal
router.use(protect, authorize("owner"));

router.post("/upload", uploadClubMedia.array("images", 6), uploadClubImages);
router.get("/dashboard", getDashboardStats);

// Sports
router.get("/sports", getAllSportsAdmin);
router.post("/sports", createSport);
router.put("/sports/:id", updateSport);
router.delete("/sports/:id", deleteSport);

// Courts & Facilities
router.get("/courts", getAllCourtsAdmin);
router.post("/courts", createCourt);
router.put("/courts/:id", updateCourt);
router.delete("/courts/:id", deleteCourt);

// Slot & Maintenance Management
router.get("/slots/schedule", getSlotSchedule);
router.patch("/courts/:id/block-slot", toggleBlockedSlot);
router.post("/courts/:id/maintenance", addMaintenancePeriod);
router.delete("/courts/:id/maintenance/:periodId", removeMaintenancePeriod);

// Bookings
router.get("/bookings", getAllBookingsAdmin);
router.patch("/bookings/:id", updateBookingAdmin);

// Customers
router.get("/customers", getAllCustomersAdmin);
router.get("/customers/:id/bookings", getCustomerHistoryAdmin);
router.patch("/customers/:id/status", toggleCustomerStatus);

// Payments
router.get("/payments", getAllPaymentsAdmin);

// Club Settings
router.get("/settings", getClubSettingsAdmin);
router.put("/settings", updateClubSettingsAdmin);

export default router;
