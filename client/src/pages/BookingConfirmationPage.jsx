import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  CheckCircle2,
  Calendar,
  Clock,
  Loader2,
  AlertCircle,
  ArrowRight,
  Trophy,
} from "lucide-react";
import api from "../services/api";
import { useClub } from "../context/ClubContext";

function BookingConfirmationPage() {
  const { id } = useParams();
  const { club } = useClub();
  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchBooking = async () => {
      try {
        const { data } = await api.get(`/bookings/${id}`);
        setBooking(data.booking);
      } catch (err) {
        setError(err.response?.data?.message || "Could not load confirmation.");
      } finally {
        setLoading(false);
      }
    };
    fetchBooking();
  }, [id]);

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-[#22c55e]" />
      </div>
    );
  }

  if (error || !booking) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16">
        <div className="p-5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 flex items-center gap-2">
          <AlertCircle className="w-5 h-5" />
          <span>{error || "Booking not found."}</span>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="glass-panel rounded-2xl p-8 text-center">
        <div className="mx-auto w-16 h-16 rounded-full bg-[#22c55e]/15 text-[#4ade80] border border-[#22c55e]/30 flex items-center justify-center mb-4">
          <CheckCircle2 className="w-9 h-9" />
        </div>

        <h1 className="text-2xl sm:text-3xl font-extrabold text-white">
          Booking Confirmed!
        </h1>
        <p className="text-zinc-400 mt-1 text-sm">
          Your payment has been verified at {club.clubName}.
        </p>

        <div className="mt-6 inline-block px-4 py-1.5 rounded-full bg-zinc-950 border border-zinc-800 text-[#4ade80] text-sm font-mono font-bold">
          Pass Code: {booking.bookingCode}
        </div>

        <div className="mt-6 glass-subcard rounded-2xl p-5 text-left space-y-3 text-sm">
          <div className="flex justify-between">
            <span className="text-zinc-400 flex items-center gap-1">
              <Trophy className="w-3.5 h-3.5" /> Sport & Court
            </span>
            <span className="font-bold text-white">
              {booking.sport?.name} — {booking.court?.name}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-zinc-400 flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5" /> Date
            </span>
            <span className="font-semibold text-white">{booking.date}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-zinc-400 flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" /> Time Slot
            </span>
            <span className="font-semibold text-white">
              {booking.startTime} – {booking.endTime}
            </span>
          </div>
          <div className="flex justify-between border-t border-zinc-800 pt-3">
            <span className="text-zinc-400">Amount Paid</span>
            <span className="font-extrabold text-[#4ade80]">
              ₹{booking.pricing?.totalAmount}
            </span>
          </div>
          {booking.payment?.razorpayPaymentId && (
            <div className="flex justify-between text-xs text-zinc-500">
              <span>Payment ID</span>
              <span className="font-mono">{booking.payment.razorpayPaymentId}</span>
            </div>
          )}
        </div>

        <div className="mt-8 flex flex-col sm:flex-row gap-3 justify-center">
          <Link
            to="/dashboard"
            className="px-6 py-3 rounded-xl bg-[#22c55e] hover:bg-[#4ade80] text-zinc-950 font-bold text-sm flex items-center justify-center gap-2 transition"
          >
            View My Bookings
            <ArrowRight className="w-4 h-4" />
          </Link>
          <Link
            to="/book"
            className="px-6 py-3 rounded-xl border border-zinc-700 hover:bg-zinc-800 text-zinc-200 font-semibold text-sm"
          >
            Book Another Slot
          </Link>
        </div>
      </div>
    </div>
  );
}

export default BookingConfirmationPage;
