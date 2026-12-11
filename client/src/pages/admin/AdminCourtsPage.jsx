import { useEffect, useState } from "react";
import {
  Plus,
  Edit,
  Trash2,
  Power,
  Upload,
  Loader2,
  AlertCircle,
  CheckCircle2,
  X,
  Clock,
} from "lucide-react";
import api from "../../services/api";
import {
  FACILITIES_LIST,
  DAYS_OF_WEEK,
  resolveImageUrl,
  handleImageError,
} from "../../utils/media";

const EMPTY_COURT = {
  name: "",
  sport: "",
  description: "",
  surfaceType: "",
  capacity: "",
  openTime: "06:00",
  closeTime: "23:00",
  operatingDays: [0, 1, 2, 3, 4, 5, 6],
  slotDurationMinutes: 60,
  pricePerHour: 1000,
  weekendMultiplier: 1.15,
  peakHours: [],
  facilities: [],
  images: [],
  isActive: true,
};

function AdminCourtsPage() {
  const [courts, setCourts] = useState([]);
  const [sports, setSports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_COURT);
  const [imageUrlInput, setImageUrlInput] = useState("");
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState({ type: "", text: "" });

  const loadData = async () => {
    setLoading(true);
    try {
      const [courtsRes, sportsRes] = await Promise.all([
        api.get("/admin/courts"),
        api.get("/admin/sports"),
      ]);
      setCourts(courtsRes.data.courts || []);
      setSports(sportsRes.data.sports || []);
    } catch (err) {
      setFeedback({
        type: "error",
        text: err.response?.data?.message || "Failed to load courts.",
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const openCreate = () => {
    setEditingId(null);
    setForm({
      ...EMPTY_COURT,
      sport: sports[0]?._id || "",
      pricePerHour: sports[0]?.basePricePerHour || 1000,
    });
    setModalOpen(true);
  };

  const openEdit = (court) => {
    setEditingId(court._id);
    setForm({
      name: court.name,
      sport: court.sport?._id || "",
      description: court.description,
      surfaceType: court.surfaceType || "",
      capacity: court.capacity || "",
      openTime: court.operatingHours?.openTime || "06:00",
      closeTime: court.operatingHours?.closeTime || "23:00",
      operatingDays: court.operatingDays || [0, 1, 2, 3, 4, 5, 6],
      slotDurationMinutes: court.slotDurationMinutes || 60,
      pricePerHour: court.pricePerHour,
      weekendMultiplier: court.dynamicPricing?.weekendMultiplier || 1.0,
      peakHours: (court.dynamicPricing?.peakHours || []).map((p) => ({
        startTime: p.startTime,
        endTime: p.endTime,
        multiplier: p.multiplier,
      })),
      facilities: court.facilities || [],
      images: court.images || [],
      isActive: court.isActive,
    });
    setModalOpen(true);
  };

  const toggleDay = (dayVal) => {
    setForm((p) => {
      const exists = p.operatingDays.includes(dayVal);
      const next = exists
        ? p.operatingDays.filter((d) => d !== dayVal)
        : [...p.operatingDays, dayVal].sort();
      return { ...p, operatingDays: next };
    });
  };

  const toggleFacility = (fac) => {
    setForm((p) => ({
      ...p,
      facilities: p.facilities.includes(fac)
        ? p.facilities.filter((f) => f !== fac)
        : [...p.facilities, fac],
    }));
  };

  const handleUpload = async (e) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    setUploading(true);
    try {
      const fd = new FormData();
      files.forEach((f) => fd.append("images", f));
      const { data } = await api.post("/admin/upload", fd, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      setForm((p) => ({ ...p, images: [...p.images, ...data.images] }));
    } catch (err) {
      setFeedback({
        type: "error",
        text: err.response?.data?.message || "Image upload failed.",
      });
    } finally {
      setUploading(false);
      e.target.value = "";
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.operatingDays.length === 0) {
      setFeedback({ type: "error", text: "Select at least one operating day." });
      return;
    }
    if (form.openTime >= form.closeTime) {
      setFeedback({
        type: "error",
        text: "Closing time must be later than opening time.",
      });
      return;
    }

    setSaving(true);
    setFeedback({ type: "", text: "" });
    const payload = {
      name: form.name,
      sport: form.sport,
      description: form.description,
      surfaceType: form.surfaceType,
      capacity: form.capacity,
      operatingHours: { openTime: form.openTime, closeTime: form.closeTime },
      operatingDays: form.operatingDays,
      slotDurationMinutes: Number(form.slotDurationMinutes),
      pricePerHour: Number(form.pricePerHour),
      dynamicPricing: {
        weekendMultiplier: Number(form.weekendMultiplier) || 1.0,
        peakHours: form.peakHours.map((p) => ({
          startTime: p.startTime,
          endTime: p.endTime,
          multiplier: Number(p.multiplier) || 1.0,
        })),
      },
      facilities: form.facilities,
      images: form.images,
      isActive: form.isActive,
    };

    try {
      const res = editingId
        ? await api.put(`/admin/courts/${editingId}`, payload)
        : await api.post("/admin/courts", payload);
      setFeedback({ type: "success", text: res.data.message });
      setModalOpen(false);
      await loadData();
    } catch (err) {
      setFeedback({
        type: "error",
        text: err.response?.data?.message || "Failed to save court.",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (court) => {
    try {
      await api.put(`/admin/courts/${court._id}`, { isActive: !court.isActive });
      await loadData();
    } catch (err) {
      setFeedback({
        type: "error",
        text: err.response?.data?.message || "Failed to update court status.",
      });
    }
  };

  const handleDelete = async (court) => {
    if (!window.confirm(`Delete "${court.name}" permanently?`)) return;
    try {
      const { data } = await api.delete(`/admin/courts/${court._id}`);
      setFeedback({ type: "success", text: data.message });
      await loadData();
    } catch (err) {
      setFeedback({
        type: "error",
        text: err.response?.data?.message || "Failed to delete court.",
      });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">
            Courts & Facilities
          </h1>
          <p className="text-sm text-zinc-400 mt-0.5">
            Configure courts for the five club sports, hours, operating days, and pricing
          </p>
        </div>

        <button
          onClick={openCreate}
          disabled={sports.length === 0}
          className="inline-flex items-center gap-2 self-start px-4 py-2.5 rounded-xl bg-[#22c55e] hover:bg-[#4ade80] disabled:opacity-50 text-zinc-950 text-sm font-bold transition"
        >
          <Plus className="w-4 h-4" />
          Add Court / Facility
        </button>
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

      {loading ? (
        <div className="py-20 flex justify-center">
          <Loader2 className="w-8 h-8 animate-spin text-[#22c55e]" />
        </div>
      ) : (
        <div className="space-y-4">
          {courts.map((court) => (
            <div
              key={court._id}
              className="glass-card rounded-2xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
            >
              <div className="flex items-start gap-4">
                <img
                  src={resolveImageUrl(court.images?.[0])}
                  alt={court.name}
                  onError={handleImageError}
                  className="w-24 h-20 rounded-xl object-cover bg-zinc-950 shrink-0"
                />
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-bold text-white text-lg">
                      {court.name}
                    </h3>
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-[#22c55e]/15 text-[#4ade80] border border-[#22c55e]/30">
                      {court.sport?.name || "Unassigned"}
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                        court.isActive
                          ? "bg-zinc-800 text-zinc-200"
                          : "bg-rose-500/15 text-rose-400"
                      }`}
                    >
                      {court.isActive ? "Active" : "Paused"}
                    </span>
                  </div>
                  <p className="text-xs text-zinc-400 mt-1 flex flex-wrap items-center gap-3">
                    <span className="flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" />
                      {court.operatingHours?.openTime} – {court.operatingHours?.closeTime} (
                      {court.slotDurationMinutes} min)
                    </span>
                    <span className="font-bold text-[#4ade80]">
                      ₹{court.pricePerHour}/hr
                    </span>
                    {court.surfaceType && <span>• {court.surfaceType}</span>}
                  </p>
                  <p className="text-xs text-zinc-500 mt-1">
                    Open days:{" "}
                    {DAYS_OF_WEEK.filter((d) =>
                      (court.operatingDays || []).includes(d.value)
                    )
                      .map((d) => d.short)
                      .join(", ")}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={() => handleToggleActive(court)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-zinc-700 hover:bg-zinc-800 text-xs font-semibold text-zinc-200"
                >
                  <Power className="w-3.5 h-3.5" />
                  {court.isActive ? "Deactivate" : "Activate"}
                </button>
                <button
                  onClick={() => openEdit(court)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-zinc-700 hover:bg-zinc-800 text-xs font-semibold text-zinc-200"
                >
                  <Edit className="w-3.5 h-3.5" />
                  Edit
                </button>
                <button
                  onClick={() => handleDelete(court)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-rose-500/40 hover:bg-rose-500/10 text-xs font-semibold text-rose-400"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="glass-modal rounded-2xl max-w-2xl w-full p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-white">
                {editingId ? "Edit Court / Facility" : "Add Court / Facility"}
              </h2>
              <button
                onClick={() => setModalOpen(false)}
                className="p-1 text-zinc-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase text-zinc-400 mb-1">
                    Court Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                    className="w-full px-3.5 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-zinc-100 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase text-zinc-400 mb-1">
                    Assigned Sport *
                  </label>
                  <select
                    required
                    value={form.sport}
                    onChange={(e) => setForm((p) => ({ ...p, sport: e.target.value }))}
                    className="w-full px-3.5 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-zinc-100 text-sm"
                  >
                    {sports.map((s) => (
                      <option key={s._id} value={s._id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase text-zinc-400 mb-1">
                  Description *
                </label>
                <textarea
                  rows={2}
                  required
                  value={form.description}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, description: e.target.value }))
                  }
                  className="w-full px-3.5 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-zinc-100 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-zinc-400 mb-1">
                    Open Time
                  </label>
                  <input
                    type="time"
                    required
                    value={form.openTime}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, openTime: e.target.value }))
                    }
                    className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-zinc-100 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-400 mb-1">
                    Close Time
                  </label>
                  <input
                    type="time"
                    required
                    value={form.closeTime}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, closeTime: e.target.value }))
                    }
                    className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-zinc-100 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-400 mb-1">
                    Slot Duration
                  </label>
                  <select
                    value={form.slotDurationMinutes}
                    onChange={(e) =>
                      setForm((p) => ({
                        ...p,
                        slotDurationMinutes: Number(e.target.value),
                      }))
                    }
                    className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-zinc-100 text-sm"
                  >
                    <option value={30}>30 min</option>
                    <option value={60}>60 min</option>
                    <option value={90}>90 min</option>
                    <option value={120}>120 min</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-400 mb-1">
                    Price (₹/hr) *
                  </label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={form.pricePerHour}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, pricePerHour: e.target.value }))
                    }
                    className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-zinc-100 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-zinc-400 mb-1">
                    Surface Type
                  </label>
                  <input
                    type="text"
                    value={form.surfaceType}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, surfaceType: e.target.value }))
                    }
                    placeholder="e.g. FIFA Pro Turf"
                    className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-zinc-100 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-400 mb-1">
                    Capacity
                  </label>
                  <input
                    type="text"
                    value={form.capacity}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, capacity: e.target.value }))
                    }
                    placeholder="e.g. 14 Players"
                    className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-zinc-100 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-zinc-400 mb-1">
                    Weekend Multiplier
                  </label>
                  <input
                    type="number"
                    step="0.05"
                    min="1"
                    max="5"
                    value={form.weekendMultiplier}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, weekendMultiplier: e.target.value }))
                    }
                    className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-zinc-100 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-400 mb-1.5">
                  Operating Days
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {DAYS_OF_WEEK.map((d) => {
                    const active = form.operatingDays.includes(d.value);
                    return (
                      <button
                        type="button"
                        key={d.value}
                        onClick={() => toggleDay(d.value)}
                        className={`px-3 py-1 rounded-lg text-xs font-bold border ${
                          active
                            ? "bg-[#22c55e] border-[#22c55e] text-zinc-950"
                            : "bg-zinc-950 border-zinc-800 text-zinc-400"
                        }`}
                      >
                        {d.short}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-400 mb-1.5">
                  Facilities
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {FACILITIES_LIST.map((fac) => {
                    const active = form.facilities.includes(fac);
                    return (
                      <button
                        type="button"
                        key={fac}
                        onClick={() => toggleFacility(fac)}
                        className={`px-2.5 py-1 rounded-lg text-xs font-medium border ${
                          active
                            ? "bg-[#22c55e]/15 border-[#22c55e] text-[#4ade80]"
                            : "bg-zinc-950 border-zinc-800 text-zinc-400"
                        }`}
                      >
                        {fac}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold text-zinc-400">
                    Peak Hour Pricing Windows
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setForm((p) => ({
                        ...p,
                        peakHours: [
                          ...p.peakHours,
                          { startTime: "18:00", endTime: "22:00", multiplier: 1.2 },
                        ],
                      }))
                    }
                    className="text-xs font-semibold text-[#4ade80]"
                  >
                    + Add Window
                  </button>
                </div>
                <div className="space-y-2">
                  {form.peakHours.map((pk, idx) => (
                    <div key={idx} className="grid grid-cols-4 gap-2 items-center">
                      <input
                        type="time"
                        value={pk.startTime}
                        onChange={(e) =>
                          setForm((p) => ({
                            ...p,
                            peakHours: p.peakHours.map((item, i) =>
                              i === idx ? { ...item, startTime: e.target.value } : item
                            ),
                          }))
                        }
                        className="px-2.5 py-1.5 rounded-lg bg-zinc-950 border border-zinc-800 text-zinc-100 text-xs"
                      />
                      <input
                        type="time"
                        value={pk.endTime}
                        onChange={(e) =>
                          setForm((p) => ({
                            ...p,
                            peakHours: p.peakHours.map((item, i) =>
                              i === idx ? { ...item, endTime: e.target.value } : item
                            ),
                          }))
                        }
                        className="px-2.5 py-1.5 rounded-lg bg-zinc-950 border border-zinc-800 text-zinc-100 text-xs"
                      />
                      <input
                        type="number"
                        step="0.05"
                        min="1"
                        max="5"
                        value={pk.multiplier}
                        onChange={(e) =>
                          setForm((p) => ({
                            ...p,
                            peakHours: p.peakHours.map((item, i) =>
                              i === idx ? { ...item, multiplier: e.target.value } : item
                            ),
                          }))
                        }
                        className="px-2.5 py-1.5 rounded-lg bg-zinc-950 border border-zinc-800 text-zinc-100 text-xs"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setForm((p) => ({
                            ...p,
                            peakHours: p.peakHours.filter((_, i) => i !== idx),
                          }))
                        }
                        className="text-xs text-rose-400 font-semibold"
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-zinc-400 mb-1.5">
                  Court Photos
                </label>
                <div className="flex gap-2">
                  <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-dashed border-[#22c55e] bg-[#22c55e]/10 text-[#4ade80] text-xs font-semibold cursor-pointer">
                    {uploading ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Upload className="w-4 h-4" />
                    )}
                    Upload
                    <input
                      type="file"
                      multiple
                      accept="image/png,image/jpeg,image/webp"
                      onChange={handleUpload}
                      className="hidden"
                    />
                  </label>
                  <input
                    type="url"
                    value={imageUrlInput}
                    onChange={(e) => setImageUrlInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        if (imageUrlInput.trim()) {
                          setForm((p) => ({
                            ...p,
                            images: [...p.images, imageUrlInput.trim()],
                          }));
                          setImageUrlInput("");
                        }
                      }
                    }}
                    placeholder="Paste image URL & click Add"
                    className="flex-1 px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-zinc-100 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!imageUrlInput.trim()) return;
                      setForm((p) => ({
                        ...p,
                        images: [...p.images, imageUrlInput.trim()],
                      }));
                      setImageUrlInput("");
                    }}
                    className="px-3 py-2 rounded-xl bg-zinc-800 text-zinc-200 text-xs font-semibold"
                  >
                    Add
                  </button>
                </div>
                {form.images.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-2">
                    {form.images.map((img, i) => (
                      <div
                        key={i}
                        className="relative w-20 h-14 rounded-lg overflow-hidden border border-zinc-700"
                      >
                        <img
                          src={resolveImageUrl(img)}
                          alt=""
                          onError={handleImageError}
                          className="w-full h-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setForm((p) => ({
                              ...p,
                              images: p.images.filter((_, idx) => idx !== i),
                            }))
                          }
                          className="absolute top-0.5 right-0.5 bg-zinc-950/90 text-white rounded-full p-0.5"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-zinc-800">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-zinc-700 text-zinc-300 text-sm font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-xl bg-[#22c55e] hover:bg-[#4ade80] text-zinc-950 text-sm font-bold"
                >
                  {saving ? "Saving..." : editingId ? "Update Court" : "Create Court"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default AdminCourtsPage;
