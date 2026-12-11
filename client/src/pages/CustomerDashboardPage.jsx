import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  CalendarCheck,
  Wallet,
  Ticket,
  Clock,
  CreditCard,
  XCircle,
  User,
  KeyRound,
  Save,
  Loader2,
  AlertCircle,
  CheckCircle2,
  ArrowRight,
} from "lucide-react";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";
import { getLocalDateString } from "../utils/media";

const STATUS_STYLES = {
  confirmed: "bg-[#22c55e]/15 text-[#4ade80] border-[#22c55e]/30",
  pending_payment: "bg-amber-500/15 text-amber-300 border-amber-500/30",
  cancelled: "bg-zinc-800 text-zinc-400 border-zinc-700",
  expired: "bg-zinc-800 text-zinc-500 border-zinc-700",
  failed: "bg-rose-500/15 text-rose-400 border-rose-500/30",
};

function CustomerDashboardPage() {
  const { user, updateProfile, changePassword } = useAuth();
  const [activeTab, setActiveTab] = useState("upcoming");
  const [bookings, setBookings] = useState([]);
  const [payments, setPayments] = useState([]);
  const [policyHours, setPolicyHours] = useState(6);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState({ type: "", text: "" });

  const [profileForm, setProfileForm] = useState({
    name: user?.name || "",
    phone: user?.phone || "",
  });
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: "",
    newPassword: "",
  });
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  useEffect(() => {
    if (user) {
      setProfileForm({ name: user.name || "", phone: user.phone || "" });
    }
  }, [user]);

  const loadData = useCallback(async () => {
    try {
      const [bRes, pRes] = await Promise.all([
        api.get("/bookings/my-bookings"),
        api.get("/payments/my-payments"),
      ]);
      setBookings(bRes.data.bookings || []);
      setPolicyHours(bRes.data.cancellationPolicyHours ?? 6);
      setPayments(pRes.data.payments || []);
    } catch (err) {
      setFeedback({
        type: "error",
        text: err.response?.data?.message || "Failed to load dashboard.",
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
    const handleFocus = () => loadData();
    window.addEventListener("focus", handleFocus);
    return () => window.removeEventListener("focus", handleFocus);
  }, [loadData]);

  const todayStr = getLocalDateString();
  const confirmed = bookings.filter((b) => b.status === "confirmed");
  const upcoming = bookings.filter(
    (b) =>
      (b.status === "confirmed" || b.status === "pending_payment") &&
      b.date >= todayStr
  );
  const previous = bookings.filter((b) => !upcoming.some((u) => u._id === b._id));
  const totalSpent = confirmed.reduce(
    (sum, b) => sum + (b.pricing?.totalAmount || 0),
    0
  );

  const handleCancel = async (booking) => {
    if (
      !window.confirm(
        `Cancel booking ${booking.bookingCode}? Confirmed bookings require cancelling at least ${policyHours} hour(s) before the slot.`
      )
    ) {
      return;
    }

    setFeedback({ type: "", text: "" });
    try {
      const { data } = await api.patch(`/bookings/${booking._id}/cancel`, {
        reason: "Cancelled by customer",
      });
      setFeedback({ type: "success", text: data.message });
      await loadData();
    } catch (err) {
      setFeedback({
        type: "error",
        text: err.response?.data?.message || "Could not cancel booking.",
      });
    }
  };

  const handleProfileSave = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    setFeedback({ type: "", text: "" });
    try {
      const res = await updateProfile(profileForm);
      setFeedback({ type: "success", text: res.message });
    } catch (err) {
      setFeedback({
        type: "error",
        text: err.response?.data?.message || "Failed to update profile.",
      });
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordSave = async (e) => {
    e.preventDefault();
    setSavingPassword(true);
    setFeedback({ type: "", text: "" });
    try {
      const res = await changePassword(passwordForm);
      setPasswordForm({ currentPassword: "", newPassword: "" });
      setFeedback({ type: "success", text: res.message });
    } catch (err) {
      setFeedback({
        type: "error",
        text: err.response?.data?.message || "Failed to change password.",
      });
    } finally {
      setSavingPassword(false);
    }
  };

  const renderBookingList = (list, emptyText) => {
    if (list.length === 0) {
      return (
        <div className="glass-panel rounded-2xl p-10 text-center text-sm text-zinc-400">
          {emptyText}
        </div>
      );
    }
    return (
      <div className="space-y-3">
        {list.map((b) => (
          <div
            key={b._id}
            className="glass-card rounded-2xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4"
          >
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-xs font-bold text-zinc-400">
                  {b.bookingCode}
                </span>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border capitalize ${
                    STATUS_STYLES[b.status] || STATUS_STYLES.cancelled
                  }`}
                >
                  {b.status.replace("_", " ")}
                </span>
              </div>
              <h3 className="text-lg font-bold text-white">
                {b.court?.name || "Court"} ({b.sport?.name || "Sport"})
              </h3>
              <p className="text-xs text-zinc-400 flex items-center gap-3">
                <span className="flex items-center gap-1">
                  <CalendarCheck className="w-3.5 h-3.5 text-[#4ade80]" />
                  {b.date}
                </span>
                <span className="flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" />
                  {b.startTime} – {b.endTime}
                </span>
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <span className="text-lg font-extrabold text-white mr-2">
                ₹{b.pricing?.totalAmount}
              </span>
              {b.status === "pending_payment" && (
                <Link
                  to={`/checkout/${b._id}`}
                  className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-[#22c55e] text-zinc-950 text-xs font-bold"
                >
                  <CreditCard className="w-3.5 h-3.5" /> Complete Payment
                </Link>
              )}
              {b.status === "confirmed" && (
                <Link
                  to={`/bookings/${b._id}/confirmation`}
                  className="px-3.5 py-2 rounded-xl border border-zinc-700 text-xs font-semibold text-zinc-200 hover:bg-zinc-800"
                >
                  View Pass
                </Link>
              )}
              {["pending_payment", "confirmed"].includes(b.status) && (
                <button
                  onClick={() => handleCancel(b)}
                  className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl border border-rose-500/40 text-rose-400 hover:bg-rose-500/10 text-xs font-semibold"
                >
                  <XCircle className="w-3.5 h-3.5" /> Cancel
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    );
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-white">My Bookings</h1>
          <p className="text-zinc-400 mt-1 text-sm">
            Reservations, payment history, and account settings
          </p>
        </div>
        <Link
          to="/book"
          className="inline-flex items-center gap-2 self-start px-5 py-2.5 rounded-xl bg-[#22c55e] hover:bg-[#4ade80] text-zinc-950 text-sm font-bold transition"
        >
          Book a Slot <ArrowRight className="w-4 h-4" />
        </Link>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <div className="glass-card rounded-2xl p-5">
          <Ticket className="w-5 h-5 text-[#4ade80] mb-2" />
          <p className="text-xs font-semibold uppercase text-zinc-400">
            Upcoming Sessions
          </p>
          <p className="text-3xl font-extrabold text-white mt-1">
            {upcoming.length}
          </p>
        </div>
        <div className="glass-card rounded-2xl p-5">
          <CalendarCheck className="w-5 h-5 text-sky-400 mb-2" />
          <p className="text-xs font-semibold uppercase text-zinc-400">
            Confirmed All-Time
          </p>
          <p className="text-3xl font-extrabold text-white mt-1">
            {confirmed.length}
          </p>
        </div>
        <div className="glass-card rounded-2xl p-5">
          <Wallet className="w-5 h-5 text-amber-400 mb-2" />
          <p className="text-xs font-semibold uppercase text-zinc-400">
            Total Spent
          </p>
          <p className="text-3xl font-extrabold text-white mt-1">
            ₹{totalSpent.toLocaleString("en-IN")}
          </p>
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

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-white/10 pb-3">
        {[
          { key: "upcoming", label: `Upcoming (${upcoming.length})` },
          { key: "previous", label: `History (${previous.length})` },
          { key: "payments", label: `Payments (${payments.length})` },
          { key: "profile", label: "Profile" },
        ].map((t) => (
          <button
            key={t.key}
            onClick={() => setActiveTab(t.key)}
            className={`px-4 py-2 rounded-xl text-sm font-semibold transition ${
              activeTab === t.key
                ? "bg-[#22c55e] text-zinc-950 font-bold"
                : "bg-white/5 backdrop-blur-md border border-white/10 text-zinc-300 hover:bg-white/10"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="py-16 flex justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-[#22c55e]" />
        </div>
      ) : activeTab === "upcoming" ? (
        renderBookingList(upcoming, "No upcoming bookings.")
      ) : activeTab === "previous" ? (
        renderBookingList(previous, "No previous bookings yet.")
      ) : activeTab === "payments" ? (
        <div className="glass-panel rounded-2xl overflow-x-auto">
          {payments.length === 0 ? (
            <p className="p-8 text-center text-sm text-zinc-400">
              No payment records yet.
            </p>
          ) : (
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-white/10 text-xs uppercase text-zinc-400 bg-zinc-950/60">
                  <th className="py-3 px-4">Booking</th>
                  <th className="py-3 px-4">Court</th>
                  <th className="py-3 px-4">Payment ID</th>
                  <th className="py-3 px-4">Amount</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800">
                {payments.map((p) => (
                  <tr key={p._id}>
                    <td className="py-3 px-4 font-mono text-xs text-zinc-300">
                      {p.booking?.bookingCode}
                    </td>
                    <td className="py-3 px-4 text-zinc-200">
                      {p.court?.name} ({p.sport?.name})
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-zinc-500">
                      {p.razorpayPaymentId || p.razorpayOrderId}
                    </td>
                    <td className="py-3 px-4 font-bold text-white">₹{p.amount}</td>
                    <td className="py-3 px-4 capitalize font-semibold text-xs text-[#4ade80]">
                      {p.status}
                    </td>
                    <td className="py-3 px-4 text-xs text-zinc-400">
                      {new Date(p.createdAt).toLocaleDateString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <form
            onSubmit={handleProfileSave}
            className="glass-panel rounded-2xl p-6 space-y-4"
          >
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <User className="w-5 h-5 text-[#4ade80]" /> Profile Details
            </h2>
            <div>
              <label className="block text-xs font-semibold uppercase text-zinc-400 mb-1">
                Full Name
              </label>
              <input
                type="text"
                required
                value={profileForm.name}
                onChange={(e) =>
                  setProfileForm((p) => ({ ...p, name: e.target.value }))
                }
                className="w-full px-3.5 py-2.5 rounded-xl glass-input text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-zinc-400 mb-1">
                Phone Number
              </label>
              <input
                type="tel"
                value={profileForm.phone}
                onChange={(e) =>
                  setProfileForm((p) => ({ ...p, phone: e.target.value }))
                }
                className="w-full px-3.5 py-2.5 rounded-xl glass-input text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={savingProfile}
              className="w-full py-2.5 rounded-xl bg-[#22c55e] hover:bg-[#4ade80] text-zinc-950 text-sm font-bold flex items-center justify-center gap-2"
            >
              <Save className="w-4 h-4" />
              {savingProfile ? "Saving..." : "Save Profile"}
            </button>
          </form>

          <form
            onSubmit={handlePasswordSave}
            className="glass-panel rounded-2xl p-6 space-y-4"
          >
            <h2 className="text-lg font-bold text-white flex items-center gap-2">
              <KeyRound className="w-5 h-5 text-[#4ade80]" /> Change Password
            </h2>
            <div>
              <label className="block text-xs font-semibold uppercase text-zinc-400 mb-1">
                Current Password
              </label>
              <input
                type="password"
                required
                value={passwordForm.currentPassword}
                onChange={(e) =>
                  setPasswordForm((p) => ({
                    ...p,
                    currentPassword: e.target.value,
                  }))
                }
                className="w-full px-3.5 py-2.5 rounded-xl glass-input text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold uppercase text-zinc-400 mb-1">
                New Password
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={passwordForm.newPassword}
                onChange={(e) =>
                  setPasswordForm((p) => ({ ...p, newPassword: e.target.value }))
                }
                className="w-full px-3.5 py-2.5 rounded-xl glass-input text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={savingPassword}
              className="w-full py-2.5 rounded-xl border border-white/15 hover:bg-white/5 text-white text-sm font-semibold flex items-center justify-center gap-2"
            >
              <KeyRound className="w-4 h-4" />
              {savingPassword ? "Updating..." : "Update Password"}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

export default CustomerDashboardPage;
