import { useCallback, useEffect, useState } from "react";
import {
  Search,
  Loader2,
  XCircle,
  CheckCircle2,
  Eye,
  X,
  AlertCircle,
} from "lucide-react";
import api from "../../services/api";

const STATUS_BADGES = {
  confirmed: "bg-[#22c55e]/15 text-[#4ade80] border-[#22c55e]/30",
  pending_payment: "bg-amber-500/15 text-amber-300 border-amber-500/30",
  cancelled: "bg-zinc-800 text-zinc-400 border-zinc-700",
  expired: "bg-zinc-800 text-zinc-500 border-zinc-700",
  failed: "bg-rose-500/15 text-rose-400 border-rose-500/30",
};

function AdminBookingsPage() {
  const [bookings, setBookings] = useState([]);
  const [sports, setSports] = useState([]);
  const [filters, setFilters] = useState({
    date: "",
    sportId: "",
    status: "",
    search: "",
  });
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);
  const [notesInput, setNotesInput] = useState("");
  const [feedback, setFeedback] = useState({ type: "", text: "" });

  const loadBookings = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      if (filters.date) params.date = filters.date;
      if (filters.sportId) params.sportId = filters.sportId;
      if (filters.status) params.status = filters.status;
      if (filters.search.trim()) params.search = filters.search.trim();

      const [bRes, sRes] = await Promise.all([
        api.get("/admin/bookings", { params }),
        api.get("/admin/sports"),
      ]);
      setBookings(bRes.data.bookings || []);
      setSports(sRes.data.sports || []);
    } catch (err) {
      setFeedback({
        type: "error",
        text: err.response?.data?.message || "Failed to load bookings.",
      });
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  const handleAction = async (bookingId, payload) => {
    setFeedback({ type: "", text: "" });
    try {
      const { data } = await api.patch(`/admin/bookings/${bookingId}`, payload);
      setFeedback({ type: "success", text: data.message });
      setBookings((prev) =>
        prev.map((b) => (b._id === bookingId ? data.booking : b))
      );
      if (selected?._id === bookingId) setSelected(data.booking);
    } catch (err) {
      setFeedback({
        type: "error",
        text: err.response?.data?.message || "Failed to update booking.",
      });
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Booking Management</h1>
        <p className="text-sm text-zinc-400 mt-0.5">
          Filter, inspect, add club notes, or cancel reservations
        </p>
      </div>

      {/* Filters */}
      <div className="glass-panel rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        <div className="relative lg:col-span-2">
          <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 top-3" />
          <input
            type="text"
            value={filters.search}
            onChange={(e) =>
              setFilters((p) => ({ ...p, search: e.target.value }))
            }
            placeholder="Search booking code, customer, court..."
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-zinc-100 text-sm"
          />
        </div>
        <input
          type="date"
          value={filters.date}
          onChange={(e) => setFilters((p) => ({ ...p, date: e.target.value }))}
          className="px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-zinc-100 text-sm"
        />
        <select
          value={filters.sportId}
          onChange={(e) =>
            setFilters((p) => ({ ...p, sportId: e.target.value }))
          }
          className="px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-zinc-100 text-sm"
        >
          <option value="">All 5 Sports</option>
          {sports.map((s) => (
            <option key={s._id} value={s._id}>
              {s.name}
            </option>
          ))}
        </select>
        <select
          value={filters.status}
          onChange={(e) => setFilters((p) => ({ ...p, status: e.target.value }))}
          className="px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-zinc-100 text-sm"
        >
          <option value="">All Statuses</option>
          <option value="confirmed">Confirmed</option>
          <option value="pending_payment">Pending Payment</option>
          <option value="cancelled">Cancelled</option>
          <option value="expired">Expired</option>
          <option value="failed">Failed</option>
        </select>
      </div>

      {feedback.text && (
        <div
          className={`p-4 rounded-xl text-sm flex items-center gap-2 border ${
            feedback.type === "success"
              ? "bg-[#22c55e]/10 border-[#22c55e]/30 text-[#4ade80]"
              : "bg-rose-500/10 border-rose-500/30 text-rose-400"
          }`}
        >
          {feedback.type === "success" ? (
            <CheckCircle2 className="w-4 h-4" />
          ) : (
            <AlertCircle className="w-4 h-4" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {loading ? (
        <div className="py-20 flex justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-[#22c55e]" />
        </div>
      ) : bookings.length === 0 ? (
        <div className="glass-panel rounded-2xl p-12 text-center text-sm text-zinc-400">
          No bookings match the selected filters.
        </div>
      ) : (
        <div className="glass-panel rounded-2xl overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-white/10 text-xs uppercase text-zinc-400 bg-zinc-950/60">
                <th className="py-3.5 px-4">Code</th>
                <th className="py-3.5 px-4">Customer</th>
                <th className="py-3.5 px-4">Sport & Court</th>
                <th className="py-3.5 px-4">Date & Slot</th>
                <th className="py-3.5 px-4">Amount</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800">
              {bookings.map((b) => (
                <tr key={b._id} className="hover:bg-zinc-800/40">
                  <td className="py-3 px-4 font-mono text-xs font-semibold text-zinc-200">
                    {b.bookingCode}
                  </td>
                  <td className="py-3 px-4">
                    <p className="font-semibold text-white">
                      {b.user?.name || "User"}
                    </p>
                    <p className="text-xs text-zinc-400">{b.user?.email}</p>
                  </td>
                  <td className="py-3 px-4">
                    <p className="font-medium text-zinc-200">
                      {b.court?.name || "Court"}
                    </p>
                    <p className="text-xs text-zinc-400">{b.sport?.name}</p>
                  </td>
                  <td className="py-3 px-4 text-zinc-300">
                    <p>{b.date}</p>
                    <p className="text-xs text-zinc-400">
                      {b.startTime} – {b.endTime}
                    </p>
                  </td>
                  <td className="py-3 px-4 font-bold text-[#4ade80]">
                    ₹{b.pricing?.totalAmount}
                  </td>
                  <td className="py-3 px-4">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border capitalize ${
                        STATUS_BADGES[b.status] || STATUS_BADGES.cancelled
                      }`}
                    >
                      {b.status.replace("_", " ")}
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => {
                          setSelected(b);
                          setNotesInput(b.ownerNotes || "");
                        }}
                        className="p-1.5 rounded-lg border border-zinc-700 hover:bg-zinc-800 text-zinc-200"
                        title="View details"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                      {["pending_payment", "confirmed"].includes(b.status) && (
                        <button
                          onClick={() => {
                            const reason = window.prompt(
                              "Reason for cancelling this booking (Cancel to abort):"
                            );
                            if (reason === null) return;
                            handleAction(b._id, { action: "cancel", reason });
                          }}
                          className="p-1.5 rounded-lg border border-rose-500/40 hover:bg-rose-500/10 text-rose-400"
                          title="Cancel booking"
                        >
                          <XCircle className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Detail Modal */}
      {selected && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="glass-modal rounded-2xl max-w-lg w-full p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-3">
              <div>
                <h2 className="text-lg font-bold text-white">
                  Booking {selected.bookingCode}
                </h2>
                <p className="text-xs text-zinc-400">
                  Created {new Date(selected.createdAt).toLocaleString()}
                </p>
              </div>
              <button
                onClick={() => setSelected(null)}
                className="p-1 text-zinc-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-zinc-400">Customer</span>
                <span className="font-semibold text-white">
                  {selected.user?.name} ({selected.user?.phone || selected.user?.email})
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-400">Sport & Court</span>
                <span className="font-semibold text-white">
                  {selected.sport?.name} — {selected.court?.name}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-400">Schedule</span>
                <span className="font-semibold text-white">
                  {selected.date} • {selected.startTime}–{selected.endTime}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-400">Payment</span>
                <span className="font-mono text-xs text-zinc-300">
                  {selected.payment?.razorpayPaymentId ||
                    selected.payment?.status ||
                    "N/A"}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-zinc-400">Total Amount</span>
                <span className="font-bold text-[#4ade80]">
                  ₹{selected.pricing?.totalAmount}
                </span>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase text-zinc-400 mb-1">
                Owner Notes
              </label>
              <textarea
                rows={2}
                value={notesInput}
                onChange={(e) => setNotesInput(e.target.value)}
                placeholder="Add internal club notes..."
                className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-zinc-100 text-sm"
              />
            </div>

            <div className="pt-3 border-t border-zinc-800 flex flex-wrap justify-end gap-2">
              <button
                onClick={() =>
                  handleAction(selected._id, { ownerNotes: notesInput })
                }
                className="px-4 py-2 rounded-xl bg-[#22c55e] hover:bg-[#4ade80] text-zinc-950 text-xs font-bold"
              >
                Save Note
              </button>
              {["pending_payment", "confirmed"].includes(selected.status) && (
                <button
                  onClick={() =>
                    handleAction(selected._id, {
                      action: "cancel",
                      reason: "Cancelled by club management",
                    })
                  }
                  className="px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-semibold"
                >
                  Cancel & Refund
                </button>
              )}
              <button
                onClick={() => setSelected(null)}
                className="px-4 py-2 rounded-xl border border-zinc-700 text-zinc-300 text-xs font-semibold"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default AdminBookingsPage;
