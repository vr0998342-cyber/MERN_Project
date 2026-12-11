import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  CalendarCheck,
  CalendarDays,
  Users,
  IndianRupee,
  RefreshCw,
  Loader2,
  AlertCircle,
  Clock,
  ArrowRight,
  TrendingUp,
} from "lucide-react";
import api from "../../services/api";

function AdminOverviewPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const loadDashboard = useCallback(async (silent = false) => {
    if (silent) setRefreshing(true);
    else setLoading(true);
    setError("");
    try {
      const res = await api.get("/admin/dashboard");
      setData(res.data);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load club dashboard.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
    const handleFocus = () => loadDashboard(true);
    window.addEventListener("focus", handleFocus);
    return () => window.removeEventListener("focus", handleFocus);
  }, [loadDashboard]);

  if (loading) {
    return (
      <div className="py-24 flex justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-[#22c55e]" />
      </div>
    );
  }

  const stats = data?.stats || {};
  const todaySlots = stats.todaySlots || { total: 0, occupied: 0, available: 0 };
  const trend = data?.trend || [];
  const maxTrendRev = Math.max(1, ...trend.map((t) => t.revenue));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Club Overview</h1>
          <p className="text-sm text-zinc-400 mt-0.5">
            Bookings, slot utilization, customers, and revenue
          </p>
        </div>

        <button
          onClick={() => loadDashboard(true)}
          disabled={refreshing}
          className="inline-flex items-center gap-2 self-start px-4 py-2 rounded-xl border border-white/10 bg-white/5 backdrop-blur-md hover:bg-white/10 text-sm font-semibold text-zinc-200 transition"
        >
          <RefreshCw className={`w-4 h-4 ${refreshing ? "animate-spin" : ""}`} />
          Refresh
        </button>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-sm flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="glass-card rounded-2xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase text-zinc-400">
              Total Bookings
            </span>
            <CalendarCheck className="w-5 h-5 text-[#4ade80]" />
          </div>
          <p className="text-3xl font-extrabold text-white mt-2">
            {stats.totalBookings || 0}
          </p>
          <p className="text-xs text-zinc-500 mt-1">
            {stats.confirmedBookings || 0} confirmed all-time
          </p>
        </div>

        <div className="glass-card rounded-2xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase text-zinc-400">
              Today&apos;s Bookings
            </span>
            <CalendarDays className="w-5 h-5 text-sky-400" />
          </div>
          <p className="text-3xl font-extrabold text-white mt-2">
            {stats.todayBookings || 0}
          </p>
          <p className="text-xs text-zinc-500 mt-1">
            Across {stats.activeCourts || 0} active courts
          </p>
        </div>

        <div className="glass-card rounded-2xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase text-zinc-400">
              Registered Customers
            </span>
            <Users className="w-5 h-5 text-indigo-400" />
          </div>
          <p className="text-3xl font-extrabold text-white mt-2">
            {stats.totalCustomers || 0}
          </p>
          <p className="text-xs text-zinc-500 mt-1">
            {stats.activeSports || 0} active sports
          </p>
        </div>

        <div className="glass-card rounded-2xl p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase text-zinc-400">
              Total Revenue
            </span>
            <IndianRupee className="w-5 h-5 text-[#4ade80]" />
          </div>
          <p className="text-3xl font-extrabold text-[#4ade80] mt-2">
            ₹{(stats.totalRevenue || 0).toLocaleString("en-IN")}
          </p>
          <p className="text-xs text-zinc-500 mt-1">Verified paid transactions</p>
        </div>
      </div>

      {/* Slot Utilization & 7-Day Revenue */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="glass-panel rounded-2xl p-6 flex flex-col justify-between">
          <div>
            <h2 className="text-base font-bold text-white">
              Today&apos;s Slot Utilization
            </h2>
            <p className="text-xs text-zinc-400 mt-0.5">
              Live availability across open courts
            </p>

            <div className="mt-6 space-y-4">
              <div className="flex items-center justify-between text-sm">
                <span className="text-zinc-400">Available Remaining</span>
                <span className="font-bold text-[#4ade80]">
                  {todaySlots.available}
                </span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-zinc-400">Occupied / Blocked</span>
                <span className="font-bold text-white">{todaySlots.occupied}</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-zinc-400">Total Scheduled Today</span>
                <span className="font-semibold text-zinc-300">
                  {todaySlots.total}
                </span>
              </div>

              <div className="w-full h-3 rounded-full bg-zinc-950 border border-zinc-800 overflow-hidden flex">
                <div
                  className="bg-zinc-600 h-full transition-all"
                  style={{
                    width: `${
                      todaySlots.total
                        ? Math.round((todaySlots.occupied / todaySlots.total) * 100)
                        : 0
                    }%`,
                  }}
                />
                <div
                  className="bg-[#22c55e] h-full transition-all"
                  style={{
                    width: `${
                      todaySlots.total
                        ? Math.round((todaySlots.available / todaySlots.total) * 100)
                        : 0
                    }%`,
                  }}
                />
              </div>
            </div>
          </div>

          <Link
            to="/admin/slots"
            className="mt-6 inline-flex items-center gap-1.5 text-xs font-semibold text-[#4ade80] hover:underline"
          >
            Manage Slot Schedules <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="lg:col-span-2 glass-panel rounded-2xl p-6">
          <div className="mb-6">
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-[#4ade80]" />
              Last 7 Days Confirmed Revenue
            </h2>
            <p className="text-xs text-zinc-400">Daily confirmed booking totals</p>
          </div>

          <div className="grid grid-cols-7 gap-3 items-end h-44 pt-4">
            {trend.map((day) => {
              const pct = Math.max(8, Math.round((day.revenue / maxTrendRev) * 100));
              return (
                <div
                  key={day.date}
                  className="flex flex-col items-center h-full justify-end"
                >
                  <span className="text-[11px] font-semibold text-zinc-300 mb-1">
                    {day.revenue > 0 ? `₹${day.revenue}` : "₹0"}
                  </span>
                  <div className="w-full max-w-[38px] bg-zinc-950 border border-zinc-800 rounded-lg h-28 flex items-end overflow-hidden">
                    <div
                      className="w-full bg-[#22c55e] rounded-t-lg transition-all"
                      style={{ height: `${day.revenue > 0 ? pct : 4}%` }}
                      title={`${day.date}: ${day.bookings} booking(s)`}
                    />
                  </div>
                  <span className="text-[11px] text-zinc-500 mt-1.5 font-medium">
                    {day.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Upcoming Reservations & Recent Transactions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="glass-panel rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <Clock className="w-4 h-4 text-[#4ade80]" />
              Upcoming Reservations
            </h2>
            <Link
              to="/admin/bookings"
              className="text-xs font-semibold text-[#4ade80] hover:underline"
            >
              View All
            </Link>
          </div>

          {!data?.upcomingReservations?.length ? (
            <p className="text-sm text-zinc-500 py-6 text-center">
              No upcoming confirmed reservations.
            </p>
          ) : (
            <div className="divide-y divide-zinc-800">
              {data.upcomingReservations.map((b) => (
                <div
                  key={b._id}
                  className="py-3 flex items-center justify-between gap-3 text-sm"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-white truncate">
                      {b.court?.name} ({b.sport?.name})
                    </p>
                    <p className="text-xs text-zinc-400">
                      {b.user?.name} • {b.date} • {b.startTime}–{b.endTime}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-bold text-[#4ade80]">
                      ₹{b.pricing?.totalAmount}
                    </p>
                    <p className="text-[11px] font-mono text-zinc-500">
                      {b.bookingCode}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="glass-panel rounded-2xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <IndianRupee className="w-4 h-4 text-[#4ade80]" />
              Recent Transactions
            </h2>
            <Link
              to="/admin/payments"
              className="text-xs font-semibold text-[#4ade80] hover:underline"
            >
              View All
            </Link>
          </div>

          {!data?.recentTransactions?.length ? (
            <p className="text-sm text-zinc-500 py-6 text-center">
              No payment transactions recorded yet.
            </p>
          ) : (
            <div className="divide-y divide-zinc-800">
              {data.recentTransactions.map((p) => (
                <div
                  key={p._id}
                  className="py-3 flex items-center justify-between gap-3 text-sm"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-white truncate">
                      {p.user?.name || "Customer"} — {p.court?.name}
                    </p>
                    <p className="text-xs text-zinc-500 font-mono">
                      {p.booking?.bookingCode || p.razorpayOrderId}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-bold text-white">₹{p.amount}</p>
                    <span
                      className={`inline-block text-[10px] uppercase font-bold px-2 py-0.5 rounded-full ${
                        p.status === "paid"
                          ? "bg-[#22c55e]/15 text-[#4ade80]"
                          : p.status === "refunded"
                          ? "bg-amber-500/15 text-amber-300"
                          : "bg-rose-500/15 text-rose-400"
                      }`}
                    >
                      {p.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default AdminOverviewPage;
