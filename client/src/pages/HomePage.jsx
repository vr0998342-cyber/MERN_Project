import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, CalendarCheck, Loader2, AlertCircle } from "lucide-react";
import api from "../services/api";
import { useClub } from "../context/ClubContext";
import { resolveImageUrl, handleImageError } from "../utils/media";

function HomePage() {
  const { club } = useClub();
  const [sports, setSports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadSports = useCallback(async () => {
    setError("");
    try {
      const { data } = await api.get("/club/sports");
      setSports(data.sports || []);
    } catch (err) {
      setError(err.response?.data?.message || "Could not load sports arenas.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSports();
    const handleFocus = () => loadSports();
    window.addEventListener("focus", handleFocus);
    return () => window.removeEventListener("focus", handleFocus);
  }, [loadSports]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      {/* Minimal Club Glass Header */}
      <section className="relative rounded-2xl overflow-hidden glass-panel">
        <img
          src={resolveImageUrl(club.heroImage)}
          alt={club.clubName}
          onError={handleImageError}
          className="absolute inset-0 w-full h-full object-cover opacity-20"
        />
        <div className="absolute inset-0 bg-zinc-950/55 backdrop-blur-sm" />
        <div className="relative p-8 sm:p-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-widest text-[#4ade80]">
              {club.clubName}
            </p>
            <h1 className="text-3xl sm:text-4xl font-extrabold text-white mt-2 tracking-tight">
              Select Your Sport Arena
            </h1>
            <p className="text-sm text-zinc-400 mt-2 leading-relaxed">
              {club.tagline}
            </p>
          </div>
          <Link
            to="/book"
            className="inline-flex items-center gap-2 self-start md:self-center px-5 py-3 rounded-xl bg-[#22c55e] hover:bg-[#4ade80] text-zinc-950 font-bold text-sm transition shrink-0 shadow-[0_0_20px_rgba(34,197,94,0.25)]"
          >
            <CalendarCheck className="w-4 h-4" />
            Quick Slot Booking
          </Link>
        </div>
      </section>

      {/* Five Sports Arenas Grid */}
      {loading ? (
        <div className="py-20 flex justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-[#22c55e]" />
        </div>
      ) : error ? (
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-sm flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      ) : sports.length === 0 ? (
        <div className="glass-panel rounded-2xl p-10 text-center text-sm text-zinc-400">
          No active sports arenas are currently available.
        </div>
      ) : (
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {sports.map((sport) => (
            <div
              key={sport._id}
              className="group glass-card rounded-2xl overflow-hidden flex flex-col"
            >
              <div className="relative h-48 bg-zinc-950/80 overflow-hidden">
                <img
                  src={resolveImageUrl(sport.image)}
                  alt={sport.name}
                  onError={handleImageError}
                  className="w-full h-full object-cover opacity-85 group-hover:scale-105 transition duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-zinc-950/90 via-zinc-950/20 to-transparent" />
                <span className="absolute top-3 right-3 px-3 py-1 rounded-full bg-zinc-950/75 backdrop-blur-md border border-white/15 text-[#4ade80] text-xs font-bold">
                  From ₹{sport.startingPrice || sport.basePricePerHour}/hr
                </span>
                <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between">
                  <h2 className="text-xl font-bold text-white">{sport.name}</h2>
                  <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-[#22c55e]/20 backdrop-blur-md text-[#4ade80] border border-[#22c55e]/35">
                    {sport.courtCount || 0} court{sport.courtCount === 1 ? "" : "s"}
                  </span>
                </div>
              </div>

              <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                <div className="space-y-2">
                  <p className="text-sm text-zinc-300/90 line-clamp-2">
                    {sport.description}
                  </p>
                  {sport.courtsPreview?.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {sport.courtsPreview.map((c) => (
                        <Link
                          key={c._id}
                          to={`/book?sportId=${sport._id}&courtId=${c._id}`}
                          className="text-[11px] px-2.5 py-1 rounded-lg bg-white/5 backdrop-blur-md border border-white/10 hover:border-[#22c55e]/50 hover:bg-[#22c55e]/10 text-zinc-200 transition"
                        >
                          {c.name} • ₹{c.pricePerHour}
                        </Link>
                      ))}
                    </div>
                  )}
                </div>

                <Link
                  to={`/book?sportId=${sport._id}`}
                  className="w-full py-2.5 px-4 rounded-xl bg-[#22c55e] hover:bg-[#4ade80] text-zinc-950 font-bold text-sm flex items-center justify-center gap-2 transition shadow-[0_0_20px_rgba(34,197,94,0.2)]"
                >
                  Book {sport.name}
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          ))}
        </section>
      )}
    </div>
  );
}

export default HomePage;
