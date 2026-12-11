import { useEffect, useState } from "react";
import {
  Plus,
  Edit,
  Trash2,
  Upload,
  Loader2,
  AlertCircle,
  CheckCircle2,
  X,
  Power,
} from "lucide-react";
import api from "../../services/api";
import { resolveImageUrl, handleImageError } from "../../utils/media";

const ALLOWED_SPORTS = [
  "Football",
  "Badminton",
  "Table Tennis",
  "Swimming",
  "Cricket",
];

const EMPTY_FORM = {
  name: "",
  description: "",
  image: "",
  basePricePerHour: 800,
  isActive: true,
  displayOrder: 0,
};

function AdminSportsPage() {
  const [sports, setSports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState({ type: "", text: "" });

  const loadSports = async () => {
    setLoading(true);
    try {
      const { data } = await api.get("/admin/sports");
      setSports(data.sports || []);
    } catch (err) {
      setFeedback({
        type: "error",
        text: err.response?.data?.message || "Failed to load sports.",
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSports();
  }, []);

  const missingSports = ALLOWED_SPORTS.filter(
    (name) => !sports.some((s) => s.name === name)
  );

  const openCreate = () => {
    if (missingSports.length === 0) return;
    setEditingId(null);
    setForm({ ...EMPTY_FORM, name: missingSports[0] });
    setModalOpen(true);
  };

  const openEdit = (sport) => {
    setEditingId(sport._id);
    setForm({
      name: sport.name,
      description: sport.description,
      image: sport.image || "",
      basePricePerHour: sport.basePricePerHour,
      isActive: sport.isActive,
      displayOrder: sport.displayOrder || 0,
    });
    setModalOpen(true);
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("images", file);
      const { data } = await api.post("/admin/upload", fd, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      setForm((p) => ({ ...p, image: data.images[0] || "" }));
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
    setSaving(true);
    setFeedback({ type: "", text: "" });
    try {
      const res = editingId
        ? await api.put(`/admin/sports/${editingId}`, form)
        : await api.post("/admin/sports", form);
      setFeedback({ type: "success", text: res.data.message });
      setModalOpen(false);
      await loadSports();
    } catch (err) {
      setFeedback({
        type: "error",
        text: err.response?.data?.message || "Could not save sport.",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (sport) => {
    try {
      await api.put(`/admin/sports/${sport._id}`, { isActive: !sport.isActive });
      await loadSports();
    } catch (err) {
      setFeedback({
        type: "error",
        text: err.response?.data?.message || "Failed to update sport.",
      });
    }
  };

  const handleDelete = async (sport) => {
    if (!window.confirm(`Remove or deactivate "${sport.name}"?`)) return;
    try {
      const { data } = await api.delete(`/admin/sports/${sport._id}`);
      setFeedback({ type: "success", text: data.message });
      await loadSports();
    } catch (err) {
      setFeedback({
        type: "error",
        text: err.response?.data?.message || "Failed to remove sport.",
      });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">
            Club Sports Management
          </h1>
          <p className="text-sm text-zinc-400 mt-0.5">
            Manage the five club sports: Football, Badminton, Table Tennis, Swimming, and Cricket
          </p>
        </div>

        {missingSports.length > 0 && (
          <button
            onClick={openCreate}
            className="inline-flex items-center gap-2 self-start px-4 py-2.5 rounded-xl bg-[#22c55e] hover:bg-[#4ade80] text-zinc-950 text-sm font-bold transition"
          >
            <Plus className="w-4 h-4" />
            Add Sport Category
          </button>
        )}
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
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {sports.map((sport) => (
            <div
              key={sport._id}
              className="group glass-card rounded-2xl overflow-hidden flex flex-col"
            >
              <div className="relative h-40 bg-zinc-950">
                <img
                  src={resolveImageUrl(sport.image)}
                  alt={sport.name}
                  onError={handleImageError}
                  className="w-full h-full object-cover opacity-85"
                />
                <div className="absolute top-3 left-3">
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                      sport.isActive
                        ? "bg-[#22c55e] text-zinc-950"
                        : "bg-zinc-800 text-zinc-400"
                    }`}
                  >
                    {sport.isActive ? "Active" : "Inactive"}
                  </span>
                </div>
              </div>

              <div className="p-5 flex-1 flex flex-col">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-lg font-bold text-white">{sport.name}</h3>
                  <span className="text-sm font-bold text-[#4ade80]">
                    ₹{sport.basePricePerHour}/hr
                  </span>
                </div>
                <p className="text-xs text-zinc-400 mt-1">
                  {sport.activeCourtCount || 0} active court(s) ({sport.courtCount || 0} total)
                </p>
                <p className="text-sm text-zinc-400 mt-2 line-clamp-2">
                  {sport.description}
                </p>

                <div className="mt-4 pt-4 border-t border-zinc-800 flex items-center gap-2 mt-auto">
                  <button
                    onClick={() => openEdit(sport)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-zinc-700 hover:bg-zinc-800 text-xs font-semibold text-zinc-200"
                  >
                    <Edit className="w-3.5 h-3.5" /> Edit
                  </button>
                  <button
                    onClick={() => handleToggleActive(sport)}
                    className="inline-flex items-center justify-center gap-1 px-3 py-2 rounded-xl border border-zinc-700 hover:bg-zinc-800 text-xs font-semibold text-zinc-200"
                  >
                    <Power className="w-3.5 h-3.5" />
                    {sport.isActive ? "Pause" : "Activate"}
                  </button>
                  <button
                    onClick={() => handleDelete(sport)}
                    className="p-2 rounded-xl border border-rose-500/40 hover:bg-rose-500/10 text-rose-400"
                    title="Remove or deactivate sport"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="glass-modal rounded-2xl max-w-lg w-full p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-white">
                {editingId ? `Edit ${form.name}` : "Add Club Sport"}
              </h2>
              <button
                onClick={() => setModalOpen(false)}
                className="p-1 text-zinc-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase text-zinc-400 mb-1">
                  Sport Category *
                </label>
                {editingId ? (
                  <input
                    type="text"
                    disabled
                    value={form.name}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-950 border border-zinc-800 text-zinc-400 text-sm"
                  />
                ) : (
                  <select
                    value={form.name}
                    onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-950 border border-zinc-800 text-zinc-100 text-sm"
                  >
                    {missingSports.map((name) => (
                      <option key={name} value={name}>
                        {name}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase text-zinc-400 mb-1">
                  Description *
                </label>
                <textarea
                  rows={3}
                  required
                  value={form.description}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, description: e.target.value }))
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-950 border border-zinc-800 text-zinc-100 text-sm"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase text-zinc-400 mb-1">
                    Base Price (₹ / hr) *
                  </label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={form.basePricePerHour}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, basePricePerHour: e.target.value }))
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-950 border border-zinc-800 text-zinc-100 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase text-zinc-400 mb-1">
                    Display Order
                  </label>
                  <input
                    type="number"
                    value={form.displayOrder}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, displayOrder: e.target.value }))
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-950 border border-zinc-800 text-zinc-100 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase text-zinc-400 mb-1">
                  Sport Image
                </label>
                <div className="flex gap-2">
                  <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-dashed border-[#22c55e] bg-[#22c55e]/10 text-[#4ade80] text-xs font-semibold cursor-pointer shrink-0">
                    {uploading ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Upload className="w-4 h-4" />
                    )}
                    Upload
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={handleImageUpload}
                      className="hidden"
                    />
                  </label>
                  <input
                    type="text"
                    value={form.image}
                    onChange={(e) =>
                      setForm((p) => ({ ...p, image: e.target.value }))
                    }
                    placeholder="Or paste image URL"
                    className="flex-1 px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-zinc-100 text-sm"
                  />
                </div>
              </div>

              <label className="flex items-center gap-2 text-sm text-zinc-300 pt-1">
                <input
                  type="checkbox"
                  checked={form.isActive}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, isActive: e.target.checked }))
                  }
                />
                Active in Customer Portal
              </label>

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
                  {saving ? "Saving..." : editingId ? "Update Sport" : "Save Sport"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default AdminSportsPage;
