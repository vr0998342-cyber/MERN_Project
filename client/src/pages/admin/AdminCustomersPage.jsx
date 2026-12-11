import { useCallback, useEffect, useState } from "react";
import {
  Search,
  Loader2,
  ShieldBan,
  CheckCircle2,
  History,
  X,
  AlertCircle,
} from "lucide-react";
import api from "../../services/api";

function AdminCustomersPage() {
  const [customers, setCustomers] = useState([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [historyModal, setHistoryModal] = useState(null);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [error, setError] = useState("");

  const loadCustomers = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const { data } = await api.get("/admin/customers", {
        params: search.trim() ? { search: search.trim() } : {},
      });
      setCustomers(data.customers || []);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load customers.");
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadCustomers();
    }, 200);
    return () => clearTimeout(timer);
  }, [loadCustomers]);

  const handleToggleStatus = async (id) => {
    try {
      const { data } = await api.patch(`/admin/customers/${id}/status`);
      setCustomers((prev) =>
        prev.map((c) => (c._id === id ? { ...c, ...data.customer } : c))
      );
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update account.");
    }
  };

  const openHistory = async (customer) => {
    setLoadingHistory(true);
    setHistoryModal({ customer, bookings: [] });
    try {
      const { data } = await api.get(`/admin/customers/${customer._id}/bookings`);
      setHistoryModal({ customer: data.customer, bookings: data.bookings || [] });
    } catch {
      setHistoryModal(null);
    } finally {
      setLoadingHistory(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Customer Management</h1>
          <p className="text-sm text-zinc-400 mt-0.5">
            Registered members, booking history, and account access
          </p>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 top-3" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, email, phone..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-zinc-800 bg-zinc-900 text-zinc-100 text-sm"
          />
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-sm flex items-center gap-2">
          <AlertCircle className="w-4 h-4" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="py-20 flex justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-[#22c55e]" />
        </div>
      ) : (
        <div className="glass-panel rounded-2xl overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-white/10 text-xs uppercase text-zinc-400 bg-zinc-950/60">
                <th className="py-3.5 px-4">Customer</th>
                <th className="py-3.5 px-4">Phone</th>
                <th className="py-3.5 px-4">Bookings</th>
                <th className="py-3.5 px-4">Total Spent</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800">
              {customers.map((c) => (
                <tr key={c._id} className="hover:bg-zinc-800/40">
                  <td className="py-3 px-4">
                    <p className="font-semibold text-white">{c.name}</p>
                    <p className="text-xs text-zinc-400">{c.email}</p>
                  </td>
                  <td className="py-3 px-4 text-zinc-300">{c.phone || "—"}</td>
                  <td className="py-3 px-4 font-semibold text-zinc-200">
                    {c.totalBookings || 0}
                  </td>
                  <td className="py-3 px-4 font-bold text-[#4ade80]">
                    ₹{(c.totalSpent || 0).toLocaleString("en-IN")}
                  </td>
                  <td className="py-3 px-4">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                        c.isActive
                          ? "bg-[#22c55e]/15 text-[#4ade80]"
                          : "bg-rose-500/15 text-rose-400"
                      }`}
                    >
                      {c.isActive ? "Active" : "Blocked"}
                    </span>
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => openHistory(c)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-zinc-700 hover:bg-zinc-800 text-xs font-semibold text-zinc-200"
                      >
                        <History className="w-3.5 h-3.5" /> History
                      </button>
                      <button
                        onClick={() => handleToggleStatus(c._id)}
                        className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border text-xs font-semibold ${
                          c.isActive
                            ? "border-rose-500/40 text-rose-400 hover:bg-rose-500/10"
                            : "border-[#22c55e]/40 text-[#4ade80] hover:bg-[#22c55e]/10"
                        }`}
                      >
                        {c.isActive ? (
                          <>
                            <ShieldBan className="w-3.5 h-3.5" /> Block
                          </>
                        ) : (
                          <>
                            <CheckCircle2 className="w-3.5 h-3.5" /> Activate
                          </>
                        )}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* History Modal */}
      {historyModal && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="glass-modal rounded-2xl max-w-2xl w-full p-6 max-h-[85vh] flex flex-col">
            <div className="flex items-center justify-between border-b border-zinc-800 pb-3 mb-4">
              <div>
                <h2 className="text-lg font-bold text-white">
                  {historyModal.customer?.name} — Booking History
                </h2>
                <p className="text-xs text-zinc-400">
                  {historyModal.customer?.email}
                </p>
              </div>
              <button
                onClick={() => setHistoryModal(null)}
                className="p-1 text-zinc-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto">
              {loadingHistory ? (
                <div className="py-12 flex justify-center">
                  <Loader2 className="w-6 h-6 animate-spin text-[#22c55e]" />
                </div>
              ) : historyModal.bookings.length === 0 ? (
                <p className="text-sm text-zinc-400 py-8 text-center">
                  This customer has not made any bookings yet.
                </p>
              ) : (
                <div className="divide-y divide-zinc-800">
                  {historyModal.bookings.map((b) => (
                    <div
                      key={b._id}
                      className="py-3 flex items-center justify-between text-sm"
                    >
                      <div>
                        <p className="font-semibold text-white">
                          {b.court?.name} ({b.sport?.name})
                        </p>
                        <p className="text-xs text-zinc-400">
                          {b.bookingCode} • {b.date} • {b.startTime}–{b.endTime}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-bold text-[#4ade80]">
                          ₹{b.pricing?.totalAmount}
                        </p>
                        <span className="text-xs capitalize text-zinc-400">
                          {b.status.replace("_", " ")}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default AdminCustomersPage;
