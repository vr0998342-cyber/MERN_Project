import { createContext, useCallback, useContext, useEffect, useState } from "react";
import api from "../services/api";

const ClubContext = createContext(null);

const DEFAULT_CLUB = {
  clubName: "ArenaSlot Private Sports Club",
  tagline: "Private Club Arenas. Instant Slot Reservations.",
  description:
    "A private members-only sports club offering championship Football, Badminton, Table Tennis, Swimming, and Cricket facilities.",
  logo: "",
  heroImage:
    "https://images.unsplash.com/photo-1518604666860-9ed391f76460?auto=format&fit=crop&w=1800&q=80",
  contact: {
    email: "concierge@arenaslot.com",
    phone: "+91 98765 43210",
    address: "42 Championship Boulevard, Indiranagar",
    city: "Bengaluru",
    state: "Karnataka",
    pincode: "560038",
  },
  openingHours: { openTime: "06:00", closeTime: "23:00" },
  cancellationPolicyHours: 6,
  convenienceFeePercent: 5,
  announcement: { enabled: false, message: "" },
};

export const ClubProvider = ({ children }) => {
  const [club, setClub] = useState(DEFAULT_CLUB);

  const refreshClub = useCallback(async () => {
    try {
      const { data } = await api.get("/club/info");
      if (data.club) setClub(data.club);
    } catch {
      // Keep defaults if unreachable
    }
  }, []);

  useEffect(() => {
    refreshClub();
    const handleFocus = () => refreshClub();
    window.addEventListener("focus", handleFocus);
    return () => window.removeEventListener("focus", handleFocus);
  }, [refreshClub]);

  return (
    <ClubContext.Provider value={{ club, setClub, refreshClub }}>
      {children}
    </ClubContext.Provider>
  );
};

export const useClub = () => {
  const ctx = useContext(ClubContext);
  if (!ctx) throw new Error("useClub must be used inside ClubProvider");
  return ctx;
};
