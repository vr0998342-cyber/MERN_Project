import { useCallback, useEffect, useState } from "react";
import {
  Lock,
  Unlock,
  Wrench,
  Trash2,
  Plus,
  Loader2,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";
import api from "../../services/api";
import { getLocalDateString } from "../../utils/media";

function AdminSlotsPage() {
  const [courts, setCourts] = useState([]);
  const [selectedCourtId, setSelectedCourtId] = useState("");
  const [view, setView] = useState("daily");
  const [date, setDate] = useState(getLocalDateString());
  const [scheduleData, setScheduleData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadingSchedule, setLoadingSchedule] = useState(false);
  const [toggling, setToggling] = useState("");
  const [maintForm, setMaintForm] = useState({
    startDate: getLocalDateString(),
    endDate: getLocalDateString(),
    startTime: "06:00",
    endTime: "12:00",
    reason: "Scheduled court maintenance",
  });
  const [feedback, setFeedback] = useState({ type: "", text: "" });

  useEffect(() => {
    const loadCourts = async () => {
      setLoading(true);
      try {
        const { data } = await api.get("/admin/courts");
        const list = data.courts || [];
        setCourts(list);
        if (list[0]) setSelectedCourtId(list[0]._id);
      } finally {
        setLoading(false);
      }
    };
    loadCourts();
  }, []);

  const loadSchedule = useCallback(async () => {
    if (!selectedCourtId || !date) return;
    setLoadingSchedule(true);
    try {
      const { data } = await api.get("/admin/slots/schedule", {
        params: { courtId: selectedCourtId, view, date },
      });
      setScheduleData(data);
    } catch (err) {
      setFeedback({
        type: "error",
        text: err.response?.data?.message || "Failed to load schedule.",
      });
    } finally {
      setLoadingSchedule(false);
    }
  }, [selectedCourtId, view, date]);

  useEffect(() => {
    loadSchedule();
  }, [loadSchedule]);

  const handleToggleBlock = async (targetDate, startTime) => {
    const key = `${targetDate}_${startTime}`;
    if (toggling) return;
    setToggling(key);
    setFeedback({ type: "", text: "" });
    try {
      const { data } = await api.patch(`/admin/courts/${selectedCourtId}/block-slot`, {
        date: targetDate,
        startTime,
      });
      setFeedback({ type: "success", text: data.message });
      await loadSchedule();
    } catch (err) {
      setFeedback({
        type: "error",
        text: err.response?.data?.message || "Could not toggle slot block.",
      });
    } finally {
      setToggling("");
    }
  };

  const handleAddMaintenance = async (e) => {
    e.preventDefault();
    setFeedback({ type: "", text: "" });
    try {
      const { data } = await api.post(
        `/admin/courts/${selectedCourtId}/maintenance`,
        maintForm
      );
      setFeedback({ type: "success", text: data.message });
      await loadSchedule();
    } catch (err) {
      setFeedback({
        type: "error",
        text: err.response?.data?.message || "Could not schedule maintenance.",
      });
    }
  };

  const handleRemoveMaintenance = async (periodId) => {
    try {
      const { data } = await api.delete(
        `/admin/courts/${selectedCourtId}/maintenance/${periodId}`
      );
      setFeedback({ type: "success", text: data.message });
      await loadSchedule();
    } catch (err) {
      setFeedback({
        type: "error",
        text: err.response?.data?.message || "Could not remove maintenance.",
      });
    }
  };

  if (loading) {
    return (
      <div className="py-20 flex justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-[#22c55e]" />
      </div>
    );
  }

  const currentCourt = scheduleData?.court;

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">
            Slot & Maintenance Schedules
          </h1>
          <p className="text-sm text-zinc-400 mt-0.5">
            Daily, weekly, and monthly availability, slot blocking, and maintenance windows
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            value={selectedCourtId}
            onChange={(e) => setSelectedCourtId(e.target.value)}
            className="px-3.5 py-2 rounded-xl border border-zinc-800 bg-zinc-900 text-zinc-100 text-sm"
          >
            {courts.map((c) => (
              <option key={c._id} value={c._id}>
                {c.name} ({c.sport?.name})
              </option>
            ))}
          </select>

          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="px-3.5 py-2 rounded-xl border border-zinc-800 bg-zinc-900 text-zinc-100 text-sm"
          />

          <div className="inline-flex rounded-xl border border-zinc-800 bg-zinc-900 p-1">
            {["daily", "weekly", "monthly"].map((v) => (
              <button
                key={v}
                onClick={() => setView(v)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold capitalize transition ${
                  view === v
                    ? "bg-[#22c55e] text-zinc-950"
                    : "text-zinc-400 hover:text-white"
                }`}
              >
                {v}
              </button>
            ))}
          </div>
        </div>
      </div>

      {feedback.text && (
        <div
          className={`p-4 rounded-xl text-sm flex items-center justify-between border ${
            feedback.type === "success"
              ? "bg-[#22c55e]/10 border-[#22c55e]/30 text-[#4ade80]"
              : "bg-rose-500/10 border-rose-500/30 text-rose-400"
          }`}
        >
          <span className="flex items-center gap-2">
            {feedback.type === "success" ? (
              <CheckCircle2 className="w-4 h-4" />
            ) : (
              <AlertCircle className="w-4 h-4" />
            )}
            {feedback.text}
          </span>
          <button
            onClick={() => setFeedback({ type: "", text: "" })}
            className="text-xs underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Schedule Viewer */}
      <div className="glass-panel rounded-2xl p-6">
        {loadingSchedule ? (
          <div className="py-12 flex justify-center">
            <Loader2 className="w-7 h-7 animate-spin text-[#22c55e]" />
          </div>
        ) : view === "daily" ? (
          (() => {
            const day = scheduleData?.schedule?.[0];
            if (!day || day.closedDay) {
              return (
                <p className="text-sm text-zinc-400 py-8 text-center">
                  This court is configured as closed on {date}.
                </p>
              );
            }
            return (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-400">
                  <span>
                    Click any <strong className="text-[#4ade80]">Open</strong> or{" "}
                    <strong className="text-rose-400">Blocked</strong> slot to toggle lock
                  </span>
                  <div className="flex gap-4">
                    <span>
                      Available: <strong className="text-[#4ade80]">{day.availableCount}</strong>
                    </span>
                    <span>
                      Booked: <strong className="text-sky-400">{day.bookedCount}</strong>
                    </span>
                    <span>
                      Blocked/Maint: <strong className="text-rose-400">{day.blockedCount}</strong>
                    </span>
                  </div>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2.5">
                  {day.slots.map((slot) => {
                    const isBlocked = slot.status === "blocked";
                    const canToggle =
                      slot.status === "available" ||
                      slot.status === "past" ||
                      isBlocked;

                    return (
                      <button
                        key={slot.startTime}
                        type="button"
                        disabled={!canToggle || toggling === `${day.date}_${slot.startTime}`}
                        onClick={() => handleToggleBlock(day.date, slot.startTime)}
                        className={`p-3 rounded-xl border text-left text-xs transition ${
                          slot.status === "booked"
                            ? "bg-sky-500/10 border-sky-500/30 text-sky-300 cursor-default"
                            : slot.status === "held"
                            ? "bg-amber-500/10 border-amber-500/30 text-amber-300 cursor-default"
                            : slot.status === "maintenance"
                            ? "bg-zinc-800 border-zinc-700 text-zinc-500 cursor-not-allowed"
                            : isBlocked
                            ? "bg-rose-500/15 border-rose-500/40 text-rose-400 hover:bg-rose-500/20"
                            : "bg-zinc-950 border-zinc-700 text-[#4ade80] hover:border-[#22c55e]"
                        }`}
                      >
                        <div className="font-bold">
                          {slot.startTime} – {slot.endTime}
                        </div>
                        <div className="mt-1 flex items-center gap-1 capitalize font-medium">
                          {isBlocked ? (
                            <>
                              <Lock className="w-3 h-3" /> Blocked
                            </>
                          ) : slot.status === "available" ? (
                            <>
                              <Unlock className="w-3 h-3" /> Open
                            </>
                          ) : (
                            slot.status
                          )}
                        </div>
                        {slot.booking?.user?.name && (
                          <div className="mt-1 text-[10px] truncate text-zinc-300">
                            {slot.booking.user.name}
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })()
        ) : view === "weekly" ? (
          <div className="space-y-4">
            {(scheduleData?.schedule || []).map((day) => (
              <div
                key={day.date}
                className="border border-zinc-800 bg-zinc-950 rounded-xl p-4 space-y-2"
              >
                <div className="flex items-center justify-between">
                  <button
                    onClick={() => {
                      setDate(day.date);
                      setView("daily");
                    }}
                    className="font-bold text-sm text-white hover:text-[#4ade80]"
                  >
                    {day.date}
                  </button>
                  <span className="text-xs text-zinc-400">
                    {day.closedDay
                      ? "Closed"
                      : `${day.bookedCount} booked • ${day.blockedCount} blocked • ${day.availableCount} open`}
                  </span>
                </div>
                {!day.closedDay && (
                  <div className="flex flex-wrap gap-1.5">
                    {day.slots.map((s) => (
                      <span
                        key={s.startTime}
                        className={`px-2 py-1 rounded text-[11px] font-semibold ${
                          s.status === "booked"
                            ? "bg-sky-500/15 text-sky-300"
                            : s.status === "blocked" || s.status === "maintenance"
                            ? "bg-rose-500/15 text-rose-400"
                            : s.status === "available"
                            ? "bg-[#22c55e]/15 text-[#4ade80]"
                            : "bg-zinc-900 text-zinc-600"
                        }`}
                      >
                        {s.startTime}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-3">
            {(scheduleData?.schedule || []).map((day) => (
              <button
                key={day.date}
                onClick={() => {
                  setDate(day.date);
                  setView("daily");
                }}
                className="p-3 rounded-xl border border-zinc-800 hover:border-[#22c55e] text-left bg-zinc-950 transition"
              >
                <div className="text-xs font-bold text-white">
                  {day.date.slice(5)}
                </div>
                {day.closedDay ? (
                  <div className="text-[11px] text-zinc-500 mt-1">Closed</div>
                ) : (
                  <div className="mt-1.5 space-y-0.5 text-[11px]">
                    <div className="text-sky-400 font-semibold">
                      {day.bookedCount} booked
                    </div>
                    <div className="text-[#4ade80]">{day.availableCount} open</div>
                    {day.blockedCount > 0 && (
                      <div className="text-rose-400">{day.blockedCount} blocked</div>
                    )}
                  </div>
                )}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Maintenance Periods */}
      <div className="glass-panel rounded-2xl p-6 space-y-5">
        <div className="flex items-center gap-2">
          <Wrench className="w-5 h-5 text-[#4ade80]" />
          <h2 className="text-lg font-bold text-white">
            Maintenance Periods — {currentCourt?.name}
          </h2>
        </div>

        <form
          onSubmit={handleAddMaintenance}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end"
        >
          <div>
            <label className="block text-xs font-semibold text-zinc-400 mb-1">
              Start Date
            </label>
            <input
              type="date"
              required
              value={maintForm.startDate}
              onChange={(e) =>
                setMaintForm((p) => ({ ...p, startDate: e.target.value }))
              }
              className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-zinc-100 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-zinc-400 mb-1">
              End Date
            </label>
            <input
              type="date"
              required
              value={maintForm.endDate}
              onChange={(e) =>
                setMaintForm((p) => ({ ...p, endDate: e.target.value }))
              }
              className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-zinc-100 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-zinc-400 mb-1">
              From
            </label>
            <input
              type="time"
              required
              value={maintForm.startTime}
              onChange={(e) =>
                setMaintForm((p) => ({ ...p, startTime: e.target.value }))
              }
              className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-zinc-100 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-zinc-400 mb-1">
              To
            </label>
            <input
              type="time"
              required
              value={maintForm.endTime}
              onChange={(e) =>
                setMaintForm((p) => ({ ...p, endTime: e.target.value }))
              }
              className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-zinc-100 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-zinc-400 mb-1">
              Reason
            </label>
            <input
              type="text"
              value={maintForm.reason}
              onChange={(e) =>
                setMaintForm((p) => ({ ...p, reason: e.target.value }))
              }
              className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-zinc-100 text-sm"
            />
          </div>
          <button
            type="submit"
            className="py-2 px-4 rounded-xl bg-[#22c55e] hover:bg-[#4ade80] text-zinc-950 text-sm font-bold flex items-center justify-center gap-1.5"
          >
            <Plus className="w-4 h-4" /> Schedule
          </button>
        </form>

        {currentCourt?.maintenancePeriods?.length > 0 && (
          <div className="divide-y divide-zinc-800 border-t border-zinc-800 pt-3">
            {currentCourt.maintenancePeriods.map((mp) => (
              <div
                key={mp._id}
                className="py-2.5 flex items-center justify-between text-sm"
              >
                <div>
                  <span className="font-semibold text-white">
                    {mp.startDate} to {mp.endDate}
                  </span>{" "}
                  <span className="text-zinc-400">
                    ({mp.startTime}–{mp.endTime}) • {mp.reason}
                  </span>
                </div>
                <button
                  onClick={() => handleRemoveMaintenance(mp._id)}
                  className="p-1.5 rounded-lg text-rose-400 hover:bg-rose-500/10"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default AdminSlotsPage;
