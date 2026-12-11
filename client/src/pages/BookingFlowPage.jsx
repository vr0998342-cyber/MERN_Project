import { useCallback, useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import {
  Calendar,
  Clock,
  Loader2,
  AlertCircle,
  CheckCircle2,
  ShieldCheck,
  Zap,
} from "lucide-react";
import api from "../services/api";
import { useClub } from "../context/ClubContext";
import { DAYS_OF_WEEK, getLocalDateString } from "../utils/media";

function BookingFlowPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { club } = useClub();

  const todayStr = getLocalDateString();
  const [sports, setSports] = useState([]);
  const [courts, setCourts] = useState([]);
  const [selectedSportId, setSelectedSportId] = useState(
    searchParams.get("sportId") || ""
  );
  const [selectedCourtId, setSelectedCourtId] = useState(
    searchParams.get("courtId") || ""
  );
  const [selectedDate, setSelectedDate] = useState(
    searchParams.get("date") && searchParams.get("date") >= todayStr
      ? searchParams.get("date")
      : todayStr
  );
  const [slots, setSlots] = useState([]);
  const [closedDay, setClosedDay] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [loadingInit, setLoadingInit] = useState(true);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [reserving, setReserving] = useState(false);
  const [error, setError] = useState("");

  const loadCatalog = useCallback(async () => {
    try {
      const [sRes, cRes] = await Promise.all([
        api.get("/club/sports"),
        api.get("/club/courts"),
      ]);
      const sList = sRes.data.sports || [];
      const cList = cRes.data.courts || [];
      setSports(sList);
      setCourts(cList);

      const paramCourtId = searchParams.get("courtId");
      const paramSportId = searchParams.get("sportId");
      const matchedCourt = cList.find((c) => c._id === paramCourtId);

      setSelectedSportId((prev) => {
        if (prev && sList.some((s) => s._id === prev)) return prev;
        return matchedCourt?.sport?._id || paramSportId || sList[0]?._id || "";
      });

      setSelectedCourtId((prev) => {
        if (prev && cList.some((c) => c._id === prev)) return prev;
        if (matchedCourt) return matchedCourt._id;
        const sportId = matchedCourt?.sport?._id || paramSportId || sList[0]?._id;
        const firstForSport = cList.find((c) => c.sport?._id === sportId);
        return firstForSport?._id || "";
      });
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load club facilities.");
    } finally {
      setLoadingInit(false);
    }
  }, [searchParams]);

  useEffect(() => {
    loadCatalog();
  }, [loadCatalog]);

  const filteredCourts = courts.filter(
    (c) => !selectedSportId || c.sport?._id === selectedSportId
  );

  const handleSportChange = (sportId) => {
    setSelectedSportId(sportId);
    const matching = courts.filter((c) => c.sport?._id === sportId);
    const nextCourtId = matching[0]?._id || "";
    setSelectedCourtId(nextCourtId);
    setSelectedSlot(null);
    setSearchParams({
      ...(sportId ? { sportId } : {}),
      ...(nextCourtId ? { courtId: nextCourtId } : {}),
      date: selectedDate,
    });
  };

  const handleCourtChange = (courtId) => {
    setSelectedCourtId(courtId);
    setSelectedSlot(null);
    setSearchParams({
      ...(selectedSportId ? { sportId: selectedSportId } : {}),
      ...(courtId ? { courtId } : {}),
      date: selectedDate,
    });
  };

  const fetchAvailability = useCallback(async () => {
    if (!selectedCourtId || !selectedDate) {
      setSlots([]);
      return;
    }
    setLoadingSlots(true);
    setSelectedSlot(null);
    setError("");
    try {
      const { data } = await api.get("/bookings/availability", {
        params: { courtId: selectedCourtId, date: selectedDate },
      });
      setClosedDay(Boolean(data.closedDay));
      setSlots(data.slots || []);
    } catch (err) {
      setSlots([]);
      setError(err.response?.data?.message || "Could not load slot availability.");
    } finally {
      setLoadingSlots(false);
    }
  }, [selectedCourtId, selectedDate]);

  useEffect(() => {
    fetchAvailability();
    const handleFocus = () => {
      loadCatalog();
      fetchAvailability();
    };
    window.addEventListener("focus", handleFocus);
    return () => window.removeEventListener("focus", handleFocus);
  }, [fetchAvailability, loadCatalog]);

  const handleHoldAndPay = async () => {
    if (!selectedSlot || !selectedCourtId) return;
    setReserving(true);
    setError("");
    try {
      const { data } = await api.post("/bookings/hold", {
        courtId: selectedCourtId,
        date: selectedDate,
        startTime: selectedSlot.startTime,
      });
      navigate(`/checkout/${data.booking._id}`);
    } catch (err) {
      setError(
        err.response?.data?.message || "Could not hold slot. Please choose another."
      );
      fetchAvailability();
    } finally {
      setReserving(false);
    }
  };

  if (loadingInit) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-[#22c55e]" />
      </div>
    );
  }

  const activeCourt = courts.find((c) => c._id === selectedCourtId);
  const activeSport = sports.find((s) => s._id === selectedSportId);
  const adjustedSlotPrice = selectedSlot
    ? Math.round(
        selectedSlot.pricing.basePrice *
          (selectedSlot.pricing.appliedMultiplier || 1)
      )
    : 0;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-white">Reserve a Slot</h1>
        <p className="text-zinc-400 mt-1 text-sm">
          Live court availability synchronized with club schedules
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          {/* Controls */}
          <div className="glass-panel rounded-2xl p-6 grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-bold uppercase text-zinc-400 mb-1.5">
                Sport
              </label>
              <select
                value={selectedSportId}
                onChange={(e) => handleSportChange(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl glass-input text-sm font-medium"
              >
                {sports.map((s) => (
                  <option key={s._id} value={s._id} className="bg-zinc-900">
                    {s.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-zinc-400 mb-1.5">
                Court / Facility
              </label>
              <select
                value={selectedCourtId}
                onChange={(e) => handleCourtChange(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl glass-input text-sm font-medium"
              >
                {filteredCourts.length === 0 ? (
                  <option value="" className="bg-zinc-900">No active courts</option>
                ) : (
                  filteredCourts.map((c) => (
                    <option key={c._id} value={c._id} className="bg-zinc-900">
                      {c.name} (₹{c.pricePerHour}/hr)
                    </option>
                  ))
                )}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-zinc-400 mb-1.5">
                Date
              </label>
              <div className="relative">
                <Calendar className="w-4 h-4 text-zinc-500 absolute left-3 top-3" />
                <input
                  type="date"
                  min={todayStr}
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="w-full pl-9 pr-3 py-2.5 rounded-xl glass-input text-sm font-medium"
                />
              </div>
            </div>
          </div>

          {/* Active Court Details */}
          {activeCourt && (
            <div className="glass-panel rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="font-bold text-white">{activeCourt.name}</h2>
                <p className="text-xs text-zinc-400 mt-0.5">
                  {activeCourt.surfaceType && `${activeCourt.surfaceType} • `}
                  {activeCourt.capacity && `${activeCourt.capacity} • `}
                  Open{" "}
                  {DAYS_OF_WEEK.filter((d) =>
                    (activeCourt.operatingDays || [0, 1, 2, 3, 4, 5, 6]).includes(
                      d.value
                    )
                  )
                    .map((d) => d.short)
                    .join(", ")}
                </p>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {(activeCourt.facilities || []).slice(0, 4).map((f) => (
                  <span
                    key={f}
                    className="text-[11px] px-2.5 py-1 rounded-lg bg-white/5 border border-white/10 text-zinc-300"
                  >
                    {f}
                  </span>
                ))}
              </div>
            </div>
          )}

          {error && (
            <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-sm flex items-center gap-2">
              <AlertCircle className="w-5 h-5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Slots */}
          <div className="glass-panel rounded-2xl p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <Clock className="w-5 h-5 text-[#4ade80]" />
                Available Slots ({selectedDate})
              </h2>

              <div className="flex flex-wrap gap-3 text-xs text-zinc-400">
                <span className="flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded bg-[#22c55e]/20 border border-[#22c55e]" />
                  Open
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded bg-amber-500/20 border border-amber-400" />
                  Held
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded bg-zinc-800 border border-zinc-700" />
                  Unavailable
                </span>
              </div>
            </div>

            {!selectedCourtId ? (
              <p className="text-sm text-zinc-400 py-8 text-center">
                No active court is available for the selected sport.
              </p>
            ) : loadingSlots ? (
              <div className="py-12 flex justify-center">
                <Loader2 className="w-7 h-7 animate-spin text-[#22c55e]" />
              </div>
            ) : closedDay ? (
              <p className="text-sm text-zinc-400 py-8 text-center">
                This court is closed on the selected day. Please choose another date.
              </p>
            ) : slots.length === 0 ? (
              <p className="text-sm text-zinc-400 py-8 text-center">
                No slots configured for this date.
              </p>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                {slots.map((slot) => {
                  const isAvailable = slot.availability === "available";
                  const isSelected = selectedSlot?.startTime === slot.startTime;

                  let styleClass =
                    "bg-zinc-950/40 border-white/5 text-zinc-600 cursor-not-allowed";
                  if (slot.availability === "held") {
                    styleClass =
                      "bg-amber-500/10 backdrop-blur-md border-amber-500/30 text-amber-300 cursor-not-allowed";
                  } else if (isSelected) {
                    styleClass =
                      "bg-[#22c55e] border-[#4ade80] text-zinc-950 shadow-[0_0_24px_rgba(34,197,94,0.35)] -translate-y-0.5";
                  } else if (isAvailable) {
                    styleClass =
                      "bg-white/5 backdrop-blur-md border-white/10 text-zinc-100 hover:bg-white/10 hover:border-[#22c55e]/60 hover:-translate-y-0.5 hover:shadow-[0_8px_24px_rgba(34,197,94,0.14)] cursor-pointer";
                  }

                  return (
                    <button
                      type="button"
                      key={slot.startTime}
                      disabled={!isAvailable}
                      onClick={() => setSelectedSlot(slot)}
                      className={`p-3 rounded-xl border text-left transition ${styleClass}`}
                    >
                      <div className="font-bold text-sm">
                        {slot.startTime} – {slot.endTime}
                      </div>
                      <div className="text-xs mt-1 flex items-center justify-between">
                        {isAvailable ? (
                          <>
                            <span
                              className={
                                isSelected
                                  ? "text-zinc-950 font-bold"
                                  : "text-[#4ade80] font-semibold"
                              }
                            >
                              ₹{slot.pricing.totalAmount}
                            </span>
                            {slot.pricing.appliedMultiplier > 1 && (
                              <Zap
                                className={`w-3 h-3 ${
                                  isSelected ? "text-zinc-950" : "text-amber-400"
                                }`}
                              />
                            )}
                          </>
                        ) : (
                          <span className="capitalize">{slot.availability}</span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Summary Card */}
        <div>
          <div className="sticky top-24 glass-panel rounded-2xl p-6 space-y-5">
            <h2 className="text-lg font-bold text-white border-b border-white/10 pb-3">
              Booking Summary
            </h2>

            {!selectedSlot ? (
              <p className="text-sm text-zinc-400 py-4">
                Select an available time slot to review pricing and lock it for payment.
              </p>
            ) : (
              <div className="space-y-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-zinc-400">Sport</span>
                  <span className="font-semibold text-white">
                    {activeSport?.name}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-400">Court</span>
                  <span className="font-semibold text-white">
                    {activeCourt?.name}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-400">Date</span>
                  <span className="font-semibold text-white">{selectedDate}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-400">Time Slot</span>
                  <span className="font-semibold text-white">
                    {selectedSlot.startTime} – {selectedSlot.endTime}
                  </span>
                </div>

                <div className="border-t border-zinc-800 pt-3 space-y-2">
                  <div className="flex justify-between text-zinc-300">
                    <span className="text-zinc-400">Base Slot Rate</span>
                    <span>₹{selectedSlot.pricing.basePrice}</span>
                  </div>
                  {selectedSlot.pricing.appliedMultiplier > 1 && (
                    <>
                      <div className="flex justify-between text-amber-300">
                        <span>Peak / Weekend Multiplier</span>
                        <span>{selectedSlot.pricing.appliedMultiplier}x</span>
                      </div>
                      <div className="flex justify-between font-medium text-zinc-200">
                        <span>Adjusted Slot Price</span>
                        <span>₹{adjustedSlotPrice}</span>
                      </div>
                    </>
                  )}
                  <div className="flex justify-between text-zinc-300">
                    <span className="text-zinc-400">
                      Club Fee ({club.convenienceFeePercent ?? 5}%)
                    </span>
                    <span>₹{selectedSlot.pricing.convenienceFee}</span>
                  </div>
                  <div className="flex justify-between text-base font-extrabold text-white border-t border-zinc-800 pt-2">
                    <span>Total Payable</span>
                    <span className="text-[#4ade80]">
                      ₹{selectedSlot.pricing.totalAmount}
                    </span>
                  </div>
                </div>
              </div>
            )}

            <button
              type="button"
              disabled={!selectedSlot || reserving}
              onClick={handleHoldAndPay}
              className="w-full py-3 px-4 rounded-xl bg-[#22c55e] hover:bg-[#4ade80] disabled:opacity-40 text-zinc-950 font-bold text-sm flex items-center justify-center gap-2 transition"
            >
              {reserving ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Reserving Slot...
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  Proceed to Payment
                </>
              )}
            </button>

            <p className="text-xs text-zinc-500 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-[#4ade80] shrink-0" />
              Selected slot is held for 10 minutes during checkout.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export default BookingFlowPage;
