import mongoose from "mongoose";

const clubSettingsSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      default: "main",
      unique: true,
    },
    clubName: {
      type: String,
      required: true,
      trim: true,
      default: "ArenaSlot Private Sports Club",
    },
    tagline: {
      type: String,
      trim: true,
      default: "Private Club Arenas. Instant Slot Reservations.",
    },
    description: {
      type: String,
      trim: true,
      default:
        "A private members-only sports club offering championship Football, Badminton, Table Tennis, Swimming, and Cricket facilities.",
    },
    logo: {
      type: String,
      default: "",
    },
    heroImage: {
      type: String,
      default:
        "https://images.unsplash.com/photo-1518604666860-9ed391f76460?auto=format&fit=crop&w=1800&q=80",
    },
    contact: {
      email: { type: String, trim: true, default: "concierge@arenaslot.com" },
      phone: { type: String, trim: true, default: "+91 98765 43210" },
      address: {
        type: String,
        trim: true,
        default: "42 Championship Boulevard, Indiranagar",
      },
      city: { type: String, trim: true, default: "Bengaluru" },
      state: { type: String, trim: true, default: "Karnataka" },
      pincode: { type: String, trim: true, default: "560038" },
    },
    openingHours: {
      openTime: { type: String, default: "06:00" },
      closeTime: { type: String, default: "23:00" },
    },
    defaultSlotDurationMinutes: {
      type: Number,
      default: 60,
      enum: [30, 60, 90, 120],
    },
    convenienceFeePercent: {
      type: Number,
      default: 5,
      min: 0,
      max: 25,
    },
    cancellationPolicyHours: {
      type: Number,
      default: 6,
      min: 0,
    },
    announcement: {
      enabled: { type: Boolean, default: false },
      message: { type: String, trim: true, default: "" },
    },
  },
  { timestamps: true }
);

clubSettingsSchema.statics.getSingleton = async function () {
  let settings = await this.findOne({ key: "main" });
  if (!settings) {
    settings = await this.create({ key: "main" });
  }
  return settings;
};

const ClubSettings = mongoose.model("ClubSettings", clubSettingsSchema);
export default ClubSettings;
