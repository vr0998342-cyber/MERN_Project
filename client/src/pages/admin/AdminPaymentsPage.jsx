import { useCallback, useEffect, useState } from "react";
import {
  Search,
  Download,
  Loader2,
  IndianRupee,
  CheckCircle2,
  XCircle,
  RotateCcw,
} from "lucide-react";
import api from "../../services/api";

function AdminPaymentsPage() {
  const [payments, setPayments] = useState([]);
  const [summary, setSummary] = useState({});
  const [filters, setFilters] = useState({
    status: "",
    dateFrom: "",
    dateTo: "",
    search: "",
  });
  const [loading, setLoading] = useState(true);

  const loadPayments = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      if (filters.status) params.status = filters.status;
      if (filters.dateFrom) params.dateFrom = filters.dateFrom;
      if (filters.dateTo) params.dateTo = filters.dateTo;
      if (filters.search.trim()) params.search = filters.search.trim();

      const { data } = await api.get("/admin/payments", { params });
      setPayments(data.payments || []);
      setSummary(data.summary || {});
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    loadPayments();
  }, [loadPayments]);

  const exportCsvReport = () => {
    const header = [
      "Date",
      "Booking Code",
      "Order ID",
      "Payment ID",
      "Customer",
      "Email",
      "Sport",
      "Court",
      "Amount (INR)",
      "Status",
    ];
    const rows = payments.map((p) => [
      new Date(p.createdAt).toISOString(),
      p.booking?.bookingCode || "",
      p.razorpayOrderId || "",
      p.razorpayPaymentId || "",
      p.user?.name || "",
      p.user?.email || "",
      p.sport?.name || "",
      p.court?.name || "",
      p.amount,
      p.status,
    ]);

    const csv = [header, ...rows]
      .map((row) =>
        row.map((val) => `"${String(val).replace(/"/g, '""')}"`).join(",")
      )
      .join("\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `arenaslot-payments-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">
            Payments & Revenue Reports
          </h1>
          <p className="text-sm text-zinc-400 mt-0.5">
            Track transactions, refunds, failed attempts, and export CSV reports
          </p>
        </div>

        <button
          onClick={exportCsvReport}
          disabled={payments.length === 0}
          className="inline-flex items-center gap-2 self-start px-4 py-2.5 rounded-xl bg-[#22c55e] hover:bg-[#4ade80] disabled:opacity-40 text-zinc-950 text-sm font-bold transition"
        >
          <Download className="w-4 h-4" />
          Export CSV Report
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="glass-card rounded-2xl p-5">
          <IndianRupee className="w-5 h-5 text-[#4ade80] mb-2" />
          <p className="text-xs font-semibold uppercase text-zinc-400">
            Collected Revenue
          </p>
          <p className="text-2xl font-extrabold text-[#4ade80] mt-1">
            ₹{(summary.totalPaidAmount || 0).toLocaleString("en-IN")}
          </p>
        </div>
        <div className="glass-card rounded-2xl p-5">
          <CheckCircle2 className="w-5 h-5 text-sky-400 mb-2" />
          <p className="text-xs font-semibold uppercase text-zinc-400">
            Paid Transactions
          </p>
          <p className="text-2xl font-extrabold text-white mt-1">
            {summary.paidCount || 0}
          </p>
        </div>
        <div className="glass-card rounded-2xl p-5">
          <RotateCcw className="w-5 h-5 text-amber-400 mb-2" />
          <p className="text-xs font-semibold uppercase text-zinc-400">
            Refunded
          </p>
          <p className="text-2xl font-extrabold text-white mt-1">
            ₹{(summary.totalRefundedAmount || 0).toLocaleString("en-IN")} (
            {summary.refundedCount || 0})
          </p>
        </div>
        <div className="glass-card rounded-2xl p-5">
          <XCircle className="w-5 h-5 text-rose-400 mb-2" />
          <p className="text-xs font-semibold uppercase text-zinc-400">
            Failed Attempts
          </p>
          <p className="text-2xl font-extrabold text-white mt-1">
            {summary.failedCount || 0}
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="glass-panel rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 top-3" />
          <input
            type="text"
            value={filters.search}
            onChange={(e) =>
              setFilters((p) => ({ ...p, search: e.target.value }))
            }
            placeholder="Order ID, payment ID, user..."
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-zinc-100 text-sm"
          />
        </div>
        <select
          value={filters.status}
          onChange={(e) =>
            setFilters((p) => ({ ...p, status: e.target.value }))
          }
          className="px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-zinc-100 text-sm"
        >
          <option value="">All Payment Statuses</option>
          <option value="paid">Paid</option>
          <option value="refunded">Refunded</option>
          <option value="failed">Failed</option>
          <option value="created">Initiated</option>
        </select>
        <input
          type="date"
          value={filters.dateFrom}
          onChange={(e) =>
            setFilters((p) => ({ ...p, dateFrom: e.target.value }))
          }
          className="px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-zinc-100 text-sm"
        />
        <input
          type="date"
          value={filters.dateTo}
          onChange={(e) =>
            setFilters((p) => ({ ...p, dateTo: e.target.value }))
          }
          className="px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-zinc-100 text-sm"
        />
      </div>

      {loading ? (
        <div className="py-20 flex justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-[#22c55e]" />
        </div>
      ) : (
        <div className="glass-panel rounded-2xl overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-white/10 text-xs uppercase text-zinc-400 bg-zinc-950/60">
                <th className="py-3.5 px-4">Order / Payment ID</th>
                <th className="py-3.5 px-4">Customer</th>
                <th className="py-3.5 px-4">Booking</th>
                <th className="py-3.5 px-4">Amount</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800">
              {payments.map((p) => (
                <tr key={p._id} className="hover:bg-zinc-800/40">
                  <td className="py-3 px-4 font-mono text-xs">
                    <p className="font-semibold text-white">
                      {p.razorpayPaymentId || "—"}
                    </p>
                    <p className="text-zinc-500">{p.razorpayOrderId}</p>
                  </td>
                  <td className="py-3 px-4">
                    <p className="font-semibold text-white">
                      {p.user?.name || "Customer"}
                    </p>
                    <p className="text-xs text-zinc-400">{p.user?.email}</p>
                  </td>
                  <td className="py-3 px-4 text-xs text-zinc-400">
                    <p className="font-mono font-semibold text-zinc-200">
                      {p.booking?.bookingCode}
                    </p>
                    <p>
                      {p.court?.name} ({p.booking?.date})
                    </p>
                  </td>
                  <td className="py-3 px-4 font-bold text-[#4ade80]">₹{p.amount}</td>
                  <td className="py-3 px-4">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-xs font-semibold capitalize ${
                        p.status === "paid"
                          ? "bg-[#22c55e]/15 text-[#4ade80]"
                          : p.status === "refunded"
                          ? "bg-amber-500/15 text-amber-300"
                          : p.status === "failed"
                          ? "bg-rose-500/15 text-rose-400"
                          : "bg-zinc-800 text-zinc-400"
                      }`}
                    >
                      {p.status}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-xs text-zinc-400">
                    {new Date(p.createdAt).toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default AdminPaymentsPage;
