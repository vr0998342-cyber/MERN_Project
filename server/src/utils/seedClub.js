import dotenv from "dotenv";
dotenv.config();

import mongoose from "mongoose";
import connectDB from "../config/db.js";
import User from "../models/User.js";
import Sport, { ALLOWED_SPORTS } from "../models/Sport.js";
import Court from "../models/Court.js";
import ClubSettings from "../models/ClubSettings.js";

const SAMPLE_SPORTS = [
  {
    name: "Football",
    slug: "football",
    description:
      "FIFA-grade 5v5 and 7v7 artificial turfs with stadium LED floodlights and shock-absorbing padding.",
    image:
      "https://images.unsplash.com/photo-1574629810360-7efbbe195018?auto=format&fit=crop&w=1200&q=80",
    basePricePerHour: 1400,
    displayOrder: 1,
  },
  {
    name: "Badminton",
    slug: "badminton",
    description:
      "BWF-certified maple wood and cushioned synthetic indoor courts with anti-glare overhead lighting.",
    image:
      "https://images.unsplash.com/photo-1626224583764-f87db24ac4ea?auto=format&fit=crop&w=1200&q=80",
    basePricePerHour: 650,
    displayOrder: 2,
  },
  {
    name: "Table Tennis",
    slug: "table-tennis",
    description:
      "Air-conditioned ITTF competition lounge with 25mm tournament tables and non-slip sports flooring.",
    image:
      "https://images.unsplash.com/photo-1534158914592-062992fbe900?auto=format&fit=crop&w=1200&q=80",
    basePricePerHour: 400,
    displayOrder: 3,
  },
  {
    name: "Swimming",
    slug: "swimming",
    description:
      "Heated 25-meter indoor lap pool with ozone water filtration, pace clocks, and dedicated shower suites.",
    image:
      "https://images.unsplash.com/photo-1530549387789-4c1017266635?auto=format&fit=crop&w=1200&q=80",
    basePricePerHour: 500,
    displayOrder: 4,
  },
  {
    name: "Cricket",
    slug: "cricket",
    description:
      "Enclosed rooftop box cricket arena and automated bowling-machine practice nets with digital scoreboards.",
    image:
      "https://images.unsplash.com/photo-1531415074968-036ba1b575da?auto=format&fit=crop&w=1200&q=80",
    basePricePerHour: 1500,
    displayOrder: 5,
  },
];

const getSampleCourts = (sportMap) => [
  {
    name: "Champions 7v7 Turf A",
    sport: sportMap.football._id,
    description:
      "Full-size 7-a-side FIFA Pro artificial turf with 400-lux LED floodlights and covered team benches.",
    surfaceType: "FIFA Pro Artificial Turf",
    capacity: "14 Players (7v7)",
    images: [
      "https://images.unsplash.com/photo-1574629810360-7efbbe195018?auto=format&fit=crop&w=1200&q=80",
    ],
    facilities: ["Floodlights", "Drinking Water", "Changing Room", "Parking", "First Aid"],
    operatingHours: { openTime: "06:00", closeTime: "23:00" },
    operatingDays: [0, 1, 2, 3, 4, 5, 6],
    slotDurationMinutes: 60,
    pricePerHour: 1400,
    dynamicPricing: {
      weekendMultiplier: 1.2,
      peakHours: [{ startTime: "18:00", endTime: "22:00", multiplier: 1.25 }],
    },
  },
  {
    name: "Arena 5v5 Cage Turf B",
    sport: sportMap.football._id,
    description:
      "Fast-paced 5-a-side enclosed cage turf ideal for evening pickups and high-tempo matches.",
    surfaceType: "Shock-Pad Turf",
    capacity: "10 Players (5v5)",
    images: [
      "https://images.unsplash.com/photo-1518604666860-9ed391f76460?auto=format&fit=crop&w=1200&q=80",
    ],
    facilities: ["Floodlights", "Drinking Water", "Parking", "Equipment Rental"],
    operatingHours: { openTime: "06:00", closeTime: "23:00" },
    operatingDays: [0, 1, 2, 3, 4, 5, 6],
    slotDurationMinutes: 60,
    pricePerHour: 1100,
    dynamicPricing: {
      weekendMultiplier: 1.15,
      peakHours: [{ startTime: "18:00", endTime: "22:00", multiplier: 1.2 }],
    },
  },
  {
    name: "Pro Smash Badminton Court 1",
    sport: sportMap.badminton._id,
    description:
      "Air-conditioned BWF synthetic mat court over sprung maple sub-floor with zero-glare LEDs.",
    surfaceType: "BWF Cushioned Mat",
    capacity: "4 Players (Doubles)",
    images: [
      "https://images.unsplash.com/photo-1626224583764-f87db24ac4ea?auto=format&fit=crop&w=1200&q=80",
    ],
    facilities: ["Air Conditioned", "Changing Room", "Washrooms", "Equipment Rental", "Drinking Water"],
    operatingHours: { openTime: "05:30", closeTime: "22:30" },
    operatingDays: [0, 1, 2, 3, 4, 5, 6],
    slotDurationMinutes: 60,
    pricePerHour: 650,
    dynamicPricing: {
      weekendMultiplier: 1.15,
      peakHours: [{ startTime: "17:00", endTime: "21:00", multiplier: 1.2 }],
    },
  },
  {
    name: "Pro Smash Badminton Court 2",
    sport: sportMap.badminton._id,
    description:
      "Dedicated maple hardwood indoor badminton court for singles drills, coaching, and league play.",
    surfaceType: "Teak Hardwood",
    capacity: "4 Players (Doubles)",
    images: [
      "https://images.unsplash.com/photo-1626224583764-f87db24ac4ea?auto=format&fit=crop&w=1200&q=80",
    ],
    facilities: ["Air Conditioned", "Changing Room", "Washrooms", "Drinking Water"],
    operatingHours: { openTime: "05:30", closeTime: "22:30" },
    operatingDays: [0, 1, 2, 3, 4, 5, 6],
    slotDurationMinutes: 60,
    pricePerHour: 600,
    dynamicPricing: {
      weekendMultiplier: 1.15,
      peakHours: [{ startTime: "17:00", endTime: "21:00", multiplier: 1.15 }],
    },
  },
  {
    name: "ITTF Championship Table Lounge",
    sport: sportMap["table-tennis"]._id,
    description:
      "Climate-controlled table tennis lounge equipped with ITTF-approved 25mm competition tables.",
    surfaceType: "ITTF Anti-Slip Mat",
    capacity: "4 Players",
    images: [
      "https://images.unsplash.com/photo-1534158914592-062992fbe900?auto=format&fit=crop&w=1200&q=80",
    ],
    facilities: ["Air Conditioned", "Equipment Rental", "Drinking Water", "Washrooms"],
    operatingHours: { openTime: "07:00", closeTime: "22:00" },
    operatingDays: [0, 1, 2, 3, 4, 5, 6],
    slotDurationMinutes: 60,
    pricePerHour: 400,
    dynamicPricing: { weekendMultiplier: 1.1, peakHours: [] },
  },
  {
    name: "Ozone 25m Indoor Lap Pool",
    sport: sportMap.swimming._id,
    description:
      "6-lane temperature-controlled indoor swimming pool with ozone purification and dedicated lap lanes.",
    surfaceType: "Heated Ozone Pool",
    capacity: "6 Lanes (Max 12 Swimmers)",
    images: [
      "https://images.unsplash.com/photo-1530549387789-4c1017266635?auto=format&fit=crop&w=1200&q=80",
    ],
    facilities: ["Changing Room", "Washrooms", "Drinking Water", "First Aid", "Parking"],
    operatingHours: { openTime: "06:00", closeTime: "21:00" },
    operatingDays: [0, 1, 2, 3, 4, 5, 6],
    slotDurationMinutes: 60,
    pricePerHour: 500,
    dynamicPricing: {
      weekendMultiplier: 1.15,
      peakHours: [{ startTime: "07:00", endTime: "10:00", multiplier: 1.1 }],
    },
  },
  {
    name: "Skyline Box Cricket Arena",
    sport: sportMap.cricket._id,
    description:
      "High-tensile netted box cricket arena with digital scoreboard, practice bowling lane, and floodlights.",
    surfaceType: "Astro Turf Pitch",
    capacity: "16 Players (8v8)",
    images: [
      "https://images.unsplash.com/photo-1531415074968-036ba1b575da?auto=format&fit=crop&w=1200&q=80",
    ],
    facilities: ["Floodlights", "Equipment Rental", "Cafeteria", "Parking", "First Aid"],
    operatingHours: { openTime: "06:00", closeTime: "23:00" },
    operatingDays: [0, 1, 2, 3, 4, 5, 6],
    slotDurationMinutes: 60,
    pricePerHour: 1500,
    dynamicPricing: {
      weekendMultiplier: 1.25,
      peakHours: [{ startTime: "19:00", endTime: "23:00", multiplier: 1.2 }],
    },
  },
];

const seedClub = async () => {
  try {
    await connectDB();

    const ownerEmail = process.env.OWNER_EMAIL || "owner@arenaslot.com";
    const ownerPassword = process.env.OWNER_PASSWORD || "Owner@123";

    await User.deleteMany({ role: { $ne: "customer" }, email: { $ne: ownerEmail } });

    let owner = await User.findOne({ email: ownerEmail });
    if (!owner) {
      owner = await User.create({
        name: "ArenaSlot Club Owner",
        email: ownerEmail,
        password: ownerPassword,
        phone: "+91 98765 43210",
        role: "owner",
        isActive: true,
      });
      console.log(`Club Owner created: ${ownerEmail}`);
    } else if (owner.role !== "owner") {
      owner.role = "owner";
      await owner.save();
    }

    await ClubSettings.getSingleton();

    // Remove any sports/courts outside the 5 allowed sports
    const disallowedSports = await Sport.find({ name: { $nin: ALLOWED_SPORTS } });
    if (disallowedSports.length > 0) {
      const disallowedIds = disallowedSports.map((s) => s._id);
      await Court.deleteMany({ sport: { $in: disallowedIds } });
      await Sport.deleteMany({ _id: { $in: disallowedIds } });
    }

    const sportMap = {};
    for (const s of SAMPLE_SPORTS) {
      let sport = await Sport.findOne({ slug: s.slug });
      if (!sport) {
        sport = await Sport.create(s);
      }
      sportMap[s.slug] = sport;
    }

    let createdCourts = 0;
    for (const c of getSampleCourts(sportMap)) {
      const exists = await Court.findOne({ name: c.name });
      if (!exists) {
        await Court.create(c);
        createdCourts++;
      }
    }

    console.log(
      `Club seed complete: ${Object.keys(sportMap).length} sports ready (${ALLOWED_SPORTS.join(", ")}), ${createdCourts} new court(s) created.`
    );
    await mongoose.disconnect();
  } catch (error) {
    console.error("Failed to seed club:", error.message);
    process.exit(1);
  }
};

seedClub();
