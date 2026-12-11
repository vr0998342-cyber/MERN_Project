import { useEffect, useState } from "react";
import {
  Save,
  Upload,
  Loader2,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import api from "../../services/api";
import { useClub } from "../../context/ClubContext";

function AdminSettingsPage() {
  const { refreshClub } = useClub();
  const [form, setForm] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingField, setUploadingField] = useState("");
  const [feedback, setFeedback] = useState({ type: "", text: "" });

  useEffect(() => {
    const loadSettings = async () => {
      setLoading(true);
      try {
        const { data } = await api.get("/admin/settings");
        setForm(data.settings);
      } catch (err) {
        setFeedback({
          type: "error",
          text: err.response?.data?.message || "Failed to load settings.",
        });
      } finally {
        setLoading(false);
      }
    };
    loadSettings();
  }, []);

  const handleUpload = async (field, e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingField(field);
    try {
      const fd = new FormData();
      fd.append("images", file);
      const { data } = await api.post("/admin/upload", fd, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      setForm((p) => ({ ...p, [field]: data.images[0] || "" }));
    } catch (err) {
      setFeedback({
        type: "error",
        text: err.response?.data?.message || "Upload failed.",
      });
    } finally {
      setUploadingField("");
      e.target.value = "";
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFeedback({ type: "", text: "" });
    try {
      const { data } = await api.put("/admin/settings", form);
      setForm(data.settings);
      await refreshClub();
      setFeedback({ type: "success", text: data.message });
    } catch (err) {
      setFeedback({
        type: "error",
        text: err.response?.data?.message || "Could not save settings.",
      });
    } finally {
      setSaving(false);
    }
  };

  if (loading || !form) {
    return (
      <div className="py-20 flex justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-[#22c55e]" />
      </div>
    );
  }

  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Club Settings</h1>
        <p className="text-sm text-zinc-400 mt-0.5">
          Manage club branding, contact info, policies, and announcements
        </p>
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

      <form onSubmit={handleSave} className="space-y-6">
        <div className="glass-panel rounded-2xl p-6 space-y-4">
          <h2 className="text-base font-bold text-white border-b border-white/10 pb-2">
            Club Identity & Imagery
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-zinc-400 mb-1">
                Club Name
              </label>
              <input
                type="text"
                required
                value={form.clubName}
                onChange={(e) =>
                  setForm((p) => ({ ...p, clubName: e.target.value }))
                }
                className="w-full px-3.5 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-zinc-100 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-400 mb-1">
                Tagline
              </label>
              <input
                type="text"
                value={form.tagline}
                onChange={(e) =>
                  setForm((p) => ({ ...p, tagline: e.target.value }))
                }
                className="w-full px-3.5 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-zinc-100 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-zinc-400 mb-1">
              Club Description
            </label>
            <textarea
              rows={3}
              value={form.description}
              onChange={(e) =>
                setForm((p) => ({ ...p, description: e.target.value }))
              }
              className="w-full px-3.5 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-zinc-100 text-sm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-zinc-400 mb-1">
                Club Logo URL / Upload
              </label>
              <div className="flex gap-2">
                <label className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-dashed border-[#22c55e] bg-[#22c55e]/10 text-[#4ade80] text-xs font-semibold cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  {uploadingField === "logo" ? "..." : "Upload"}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleUpload("logo", e)}
                    className="hidden"
                  />
                </label>
                <input
                  type="text"
                  value={form.logo || ""}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, logo: e.target.value }))
                  }
                  className="flex-1 px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-zinc-100 text-xs"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-400 mb-1">
                Header Banner Image URL / Upload
              </label>
              <div className="flex gap-2">
                <label className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-dashed border-[#22c55e] bg-[#22c55e]/10 text-[#4ade80] text-xs font-semibold cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  {uploadingField === "heroImage" ? "..." : "Upload"}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleUpload("heroImage", e)}
                    className="hidden"
                  />
                </label>
                <input
                  type="text"
                  value={form.heroImage || ""}
                  onChange={(e) =>
                    setForm((p) => ({ ...p, heroImage: e.target.value }))
                  }
                  className="flex-1 px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-zinc-100 text-xs"
                />
              </div>
            </div>
          </div>
        </div>

        <div className="glass-panel rounded-2xl p-6 space-y-4">
          <h2 className="text-base font-bold text-white border-b border-white/10 pb-2">
            Contact & Address
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-zinc-400 mb-1">
                Contact Email
              </label>
              <input
                type="email"
                value={form.contact?.email || ""}
                onChange={(e) =>
                  setForm((p) => ({
                    ...p,
                    contact: { ...p.contact, email: e.target.value },
                  }))
                }
                className="w-full px-3.5 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-zinc-100 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-400 mb-1">
                Contact Phone
              </label>
              <input
                type="text"
                value={form.contact?.phone || ""}
                onChange={(e) =>
                  setForm((p) => ({
                    ...p,
                    contact: { ...p.contact, phone: e.target.value },
                  }))
                }
                className="w-full px-3.5 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-zinc-100 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-zinc-400 mb-1">
                Club Address
              </label>
              <input
                type="text"
                value={form.contact?.address || ""}
                onChange={(e) =>
                  setForm((p) => ({
                    ...p,
                    contact: { ...p.contact, address: e.target.value },
                  }))
                }
                className="w-full px-3.5 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-zinc-100 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-400 mb-1">
                City
              </label>
              <input
                type="text"
                value={form.contact?.city || ""}
                onChange={(e) =>
                  setForm((p) => ({
                    ...p,
                    contact: { ...p.contact, city: e.target.value },
                  }))
                }
                className="w-full px-3.5 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-zinc-100 text-sm"
              />
            </div>
          </div>
        </div>

        <div className="glass-panel rounded-2xl p-6 space-y-4">
          <h2 className="text-base font-bold text-white border-b border-white/10 pb-2">
            Hours & Booking Policies
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-semibold text-zinc-400 mb-1">
                Opening Time
              </label>
              <input
                type="time"
                value={form.openingHours?.openTime || "06:00"}
                onChange={(e) =>
                  setForm((p) => ({
                    ...p,
                    openingHours: { ...p.openingHours, openTime: e.target.value },
                  }))
                }
                className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-zinc-100 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-400 mb-1">
                Closing Time
              </label>
              <input
                type="time"
                value={form.openingHours?.closeTime || "23:00"}
                onChange={(e) =>
                  setForm((p) => ({
                    ...p,
                    openingHours: { ...p.openingHours, closeTime: e.target.value },
                  }))
                }
                className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-zinc-100 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-400 mb-1">
                Free Cancel Window (hrs)
              </label>
              <input
                type="number"
                min="0"
                value={form.cancellationPolicyHours ?? 6}
                onChange={(e) =>
                  setForm((p) => ({
                    ...p,
                    cancellationPolicyHours: Number(e.target.value),
                  }))
                }
                className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-zinc-100 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-zinc-400 mb-1">
                Convenience Fee (%)
              </label>
              <input
                type="number"
                min="0"
                max="25"
                value={form.convenienceFeePercent ?? 5}
                onChange={(e) =>
                  setForm((p) => ({
                    ...p,
                    convenienceFeePercent: Number(e.target.value),
                  }))
                }
                className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-zinc-100 text-sm"
              />
            </div>
          </div>
        </div>

        <div className="glass-panel rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-white/10 pb-2">
            <h2 className="text-base font-bold text-white">
              Club-Wide Announcement
            </h2>
            <label className="flex items-center gap-2 text-xs font-semibold text-zinc-300">
              <input
                type="checkbox"
                checked={Boolean(form.announcement?.enabled)}
                onChange={(e) =>
                  setForm((p) => ({
                    ...p,
                    announcement: { ...p.announcement, enabled: e.target.checked },
                  }))
                }
              />
              Show Banner in Customer Portal
            </label>
          </div>
          <input
            type="text"
            value={form.announcement?.message || ""}
            onChange={(e) =>
              setForm((p) => ({
                ...p,
                announcement: { ...p.announcement, message: e.target.value },
              }))
            }
            placeholder="Optional club notice for members..."
            className="w-full px-3.5 py-2.5 rounded-xl bg-zinc-950 border border-zinc-800 text-zinc-100 text-sm"
          />
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#22c55e] hover:bg-[#4ade80] text-zinc-950 text-sm font-bold transition"
        >
          {saving ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Save className="w-4 h-4" />
          )}
          Save Club Settings
        </button>
      </form>
    </div>
  );
}

export default AdminSettingsPage;
