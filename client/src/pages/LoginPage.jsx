import { useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { Mail, Lock, LogIn, AlertCircle, Loader2, Trophy } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useClub } from "../context/ClubContext";
import { resolveImageUrl, handleImageError } from "../utils/media";

function LoginPage() {
  const { login, isAuthenticated, user, loading } = useAuth();
  const { club } = useClub();
  const navigate = useNavigate();
  const location = useLocation();

  const [formData, setFormData] = useState({ email: "", password: "" });
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (!loading && isAuthenticated) {
    return <Navigate to={user?.role === "owner" ? "/admin" : "/"} replace />;
  }

  const handleChange = (e) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const getRedirectPath = (role) => {
    if (role === "owner") return "/admin";
    if (location.state?.from?.pathname && location.state.from.pathname !== "/login") {
      return `${location.state.from.pathname}${location.state.from.search || ""}`;
    }
    return "/";
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);

    try {
      const data = await login(formData);
      navigate(getRedirectPath(data.user.role), { replace: true });
    } catch (err) {
      setError(
        err.response?.data?.message || "Invalid credentials. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen glass-backdrop flex items-center justify-center px-4 py-12 relative overflow-hidden">
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <img
          src={resolveImageUrl(club.heroImage)}
          alt=""
          onError={handleImageError}
          className="w-full h-full object-cover opacity-20 blur-xl scale-105"
        />
        <div className="absolute inset-0 bg-zinc-950/55" />
        <div className="absolute -top-24 -left-24 w-[28rem] h-[28rem] rounded-full bg-[#22c55e]/15 blur-[130px]" />
        <div className="absolute -bottom-24 -right-24 w-[28rem] h-[28rem] rounded-full bg-emerald-400/12 blur-[130px]" />
      </div>
      <div className="relative z-10 max-w-md w-full glass-panel rounded-2xl p-8 hover:border-[#22c55e]/40 transition-all duration-300">
        <div className="text-center mb-7">
          <div className="mx-auto w-12 h-12 rounded-xl bg-[#22c55e] text-zinc-950 flex items-center justify-center mb-4 shadow-[0_0_25px_rgba(34,197,94,0.3)]">
            <Trophy className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-bold text-white tracking-tight">
            {club.clubName}
          </h1>
          <p className="text-sm text-zinc-400 mt-1">
            Sign in to access courts and slot reservations
          </p>
        </div>

        {error && (
          <div className="mb-5 p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 flex items-center gap-2.5 text-sm text-rose-400">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1.5">
              Email Address
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-zinc-500 absolute left-3.5 top-3.5" />
              <input
                type="email"
                name="email"
                required
                value={formData.email}
                onChange={handleChange}
                placeholder="you@example.com"
                className="w-full pl-10 pr-4 py-2.5 rounded-xl glass-input text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1.5">
              Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-zinc-500 absolute left-3.5 top-3.5" />
              <input
                type="password"
                name="password"
                required
                value={formData.password}
                onChange={handleChange}
                placeholder="Enter your password"
                className="w-full pl-10 pr-4 py-2.5 rounded-xl glass-input text-sm"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 px-4 rounded-xl bg-[#22c55e] hover:bg-[#4ade80] disabled:opacity-60 text-zinc-950 font-bold text-sm flex items-center justify-center gap-2 transition"
          >
            {submitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Signing in...
              </>
            ) : (
              <>
                <LogIn className="w-4 h-4" />
                Sign In
              </>
            )}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-zinc-400">
          New member?{" "}
          <Link
            to="/register"
            className="text-[#4ade80] hover:underline font-semibold"
          >
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}

export default LoginPage;
