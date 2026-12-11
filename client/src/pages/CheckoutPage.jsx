import { useEffect, useState } from "react";
import { useNavigate, useParams, Link } from "react-router-dom";
import {
  CreditCard,
  Clock,
  ShieldCheck,
  AlertCircle,
  Loader2,
  XCircle,
  CheckCircle2,
} from "lucide-react";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";

const loadRazorpayScript = () => {
  return new Promise((resolve) => {
    if (window.Razorpay) return resolve(true);
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
};

function CheckoutPage() {
  const { bookingId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [booking, setBooking] = useState(null);
  const [orderData, setOrderData] = useState(null);
  const [secondsLeft, setSecondsLeft] = useState(null);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const initCheckout = async () => {
      setLoading(true);
      setError("");
      try {
        const bookingRes = await api.get(`/bookings/${bookingId}`);
        const b = bookingRes.data.booking;
        setBooking(b);

        if (b.status === "confirmed") {
          navigate(`/bookings/${b._id}/confirmation`, { replace: true });
          return;
        }

        if (b.status !== "pending_payment") {
          setError(`This booking hold is ${b.status}. Please select a slot again.`);
          setLoading(false);
          return;
        }

        const orderRes = await api.post("/payments/create-order", {
          bookingId: b._id,
        });
        setOrderData(orderRes.data);
      } catch (err) {
        setError(
          err.response?.data?.message || "Failed to initialize payment checkout."
        );
      } finally {
        setLoading(false);
      }
    };
    initCheckout();
  }, [bookingId, navigate]);

  useEffect(() => {
    if (!booking?.holdExpiresAt || booking.status !== "pending_payment") return;

    let interval;
    const updateTimer = () => {
      const diff = Math.max(
        0,
        Math.floor((new Date(booking.holdExpiresAt) - new Date()) / 1000)
      );
      setSecondsLeft(diff);
      if (diff === 0) {
        setError(
          "Your 10-minute checkout hold has expired. Please select a slot again."
        );
        if (interval) clearInterval(interval);
      }
    };

    updateTimer();
    interval = setInterval(updateTimer, 1000);
    return () => clearInterval(interval);
  }, [booking?.holdExpiresAt, booking?.status]);

  const formatCountdown = (secs) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  };

  const handleRazorpayPay = async () => {
    if (!orderData || secondsLeft === 0) return;
    setProcessing(true);
    setError("");

    const loaded = await loadRazorpayScript();
    if (!loaded) {
      setError("Failed to load Razorpay Checkout SDK.");
      setProcessing(false);
      return;
    }

    const options = {
      key: orderData.keyId,
      amount: orderData.order.amount,
      currency: orderData.order.currency,
      name: "ArenaSlot Sports Club",
      description: `${booking.court?.name} (${booking.date} ${booking.startTime})`,
      order_id: orderData.order.id,
      prefill: {
        name: user?.name || "",
        email: user?.email || "",
        contact: user?.phone || "",
      },
      theme: { color: "#22c55e" },
      handler: async (response) => {
        try {
          await api.post("/payments/verify", {
            bookingId: booking._id,
            razorpay_order_id: response.razorpay_order_id,
            razorpay_payment_id: response.razorpay_payment_id,
            razorpay_signature: response.razorpay_signature,
          });
          navigate(`/bookings/${booking._id}/confirmation`, { replace: true });
        } catch (err) {
          setError(
            err.response?.data?.message || "Payment verification failed."
          );
          setProcessing(false);
        }
      },
      modal: {
        ondismiss: () => setProcessing(false),
      },
    };

    const rzp = new window.Razorpay(options);
    rzp.on("payment.failed", async (resp) => {
      try {
        await api.post("/payments/failure", {
          bookingId: booking._id,
          razorpay_order_id: orderData.order.id,
          reason: resp.error?.description || "Payment failed",
        });
      } catch {
        // Ignore secondary logging failure
      }
      setBooking((prev) => ({ ...prev, status: "failed" }));
      setError(resp.error?.description || "Payment failed. Hold released.");
      setProcessing(false);
    });
    rzp.open();
  };

  const handleSandboxPay = async () => {
    if (!orderData || secondsLeft === 0) return;
    setProcessing(true);
    setError("");
    try {
      await api.post("/payments/verify", {
        bookingId: booking._id,
        razorpay_order_id: orderData.order.id,
        simulateDemo: true,
      });
      navigate(`/bookings/${booking._id}/confirmation`, { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || "Payment verification failed.");
    } finally {
      setProcessing(false);
    }
  };

  const handlePaymentFailure = async () => {
    if (!orderData) return;
    setProcessing(true);
    try {
      await api.post("/payments/failure", {
        bookingId: booking._id,
        razorpay_order_id: orderData.order.id,
        reason: "Payment failed / cancelled during checkout",
      });
      setError("Payment failed. Slot hold has been released.");
      setBooking((prev) => ({ ...prev, status: "failed" }));
    } catch (err) {
      setError(err.response?.data?.message || "Could not record failure.");
    } finally {
      setProcessing(false);
    }
  };

  const handleCancelHold = async () => {
    try {
      await api.patch(`/bookings/${booking._id}/cancel`, {
        reason: "Cancelled during checkout",
      });
      navigate(`/book?sportId=${booking.sport?._id}&courtId=${booking.court?._id}`);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to release hold.");
    }
  };

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-[#22c55e]" />
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="glass-panel rounded-2xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-white/10 pb-4">
          <div>
            <h1 className="text-2xl font-bold text-white">Checkout & Payment</h1>
            {booking && (
              <p className="text-xs text-zinc-400 mt-1">
                Reference:{" "}
                <span className="font-mono font-semibold text-zinc-200">
                  {booking.bookingCode}
                </span>
              </p>
            )}
          </div>

          {secondsLeft !== null && booking?.status === "pending_payment" && (
            <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-300 text-sm font-bold">
              <Clock className="w-4 h-4" />
              <span>Hold expires in {formatCountdown(secondsLeft)}</span>
            </div>
          )}
        </div>

        {error && (
          <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-sm flex items-start gap-2.5">
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
            <div>
              <p>{error}</p>
              <Link to="/book" className="inline-block mt-2 font-semibold underline">
                Choose another slot
              </Link>
            </div>
          </div>
        )}

        {booking && (
          <div className="glass-subcard rounded-xl p-5 space-y-2.5 text-sm">
            <div className="flex justify-between">
              <span className="text-zinc-400">Sport</span>
              <span className="font-semibold text-white">{booking.sport?.name}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-zinc-400">Court / Facility</span>
              <span className="font-bold text-white">{booking.court?.name}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-zinc-400">Date & Slot</span>
              <span className="font-semibold text-white">
                {booking.date} • {booking.startTime} – {booking.endTime}
              </span>
            </div>
            <div className="flex justify-between border-t border-zinc-800 pt-2.5 text-base font-extrabold text-white">
              <span>Total Payable</span>
              <span className="text-[#4ade80]">₹{booking.pricing?.totalAmount}</span>
            </div>
          </div>
        )}

        {orderData && booking?.status === "pending_payment" && secondsLeft > 0 && (
          <div className="space-y-4">
            {orderData.mode === "razorpay" ? (
              <button
                onClick={handleRazorpayPay}
                disabled={processing}
                className="w-full py-3.5 px-4 rounded-xl bg-[#22c55e] hover:bg-[#4ade80] disabled:opacity-60 text-zinc-950 font-bold text-sm flex items-center justify-center gap-2 transition"
              >
                {processing ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <CreditCard className="w-4 h-4" />
                )}
                Pay ₹{booking.pricing.totalAmount} with Razorpay
              </button>
            ) : (
              <div className="p-5 rounded-xl bg-zinc-950 border border-[#22c55e]/30 space-y-3">
                <p className="text-xs font-semibold text-[#4ade80] uppercase tracking-wide">
                  Razorpay Sandbox Verification Mode
                </p>
                <p className="text-xs text-zinc-400">
                  Order ID: <span className="font-mono text-zinc-300">{orderData.order.id}</span>
                </p>
                <div className="flex flex-col sm:flex-row gap-3 pt-1">
                  <button
                    onClick={handleSandboxPay}
                    disabled={processing}
                    className="flex-1 py-3 px-4 rounded-xl bg-[#22c55e] hover:bg-[#4ade80] text-zinc-950 font-bold text-sm flex items-center justify-center gap-2 transition"
                  >
                    {processing ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <CheckCircle2 className="w-4 h-4" />
                    )}
                    Pay ₹{booking.pricing.totalAmount} & Confirm
                  </button>
                  <button
                    onClick={handlePaymentFailure}
                    disabled={processing}
                    className="py-3 px-4 rounded-xl border border-rose-500/40 text-rose-400 hover:bg-rose-500/10 font-semibold text-sm flex items-center justify-center gap-2 transition"
                  >
                    <XCircle className="w-4 h-4" />
                    Cancel Payment
                  </button>
                </div>
              </div>
            )}

            <div className="flex items-center justify-between pt-2">
              <span className="text-xs text-zinc-500 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-[#4ade80]" />
                Server-verified HMAC payment confirmation
              </span>
              <button
                type="button"
                onClick={handleCancelHold}
                className="text-xs font-semibold text-zinc-400 hover:text-rose-400"
              >
                Release hold & go back
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default CheckoutPage;
