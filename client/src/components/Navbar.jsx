import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import {
  Trophy,
  Menu,
  X,
  User,
  LogOut,
  ShieldCheck,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useClub } from "../context/ClubContext";
import { resolveImageUrl } from "../utils/media";

function Navbar() {
  const { user, logout } = useAuth();
  const { club } = useClub();
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    setMobileOpen(false);
    navigate("/login");
  };

  const navLinkClass = ({ isActive }) =>
    `px-3 py-1.5 rounded-lg text-sm font-medium transition-all ${
      isActive
        ? "text-[#4ade80] bg-[#22c55e]/10 border border-[#22c55e]/25"
        : "text-zinc-400 hover:text-white hover:bg-white/5"
    }`;

  const isOwner = user?.role === "owner";

  return (
    <header className="sticky top-0 z-40 bg-zinc-950/40 backdrop-blur-2xl border-b border-white/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2.5">
          {club.logo ? (
            <img
              src={resolveImageUrl(club.logo)}
              alt={club.clubName}
              className="w-9 h-9 rounded-lg object-cover border border-white/15"
            />
          ) : (
            <div className="w-9 h-9 rounded-lg bg-[#22c55e] flex items-center justify-center text-zinc-950 shadow-[0_0_20px_rgba(34,197,94,0.35)]">
              <Trophy className="w-5 h-5" />
            </div>
          )}
          <span className="text-xl font-bold tracking-tight text-white">
            Arena<span className="text-[#4ade80]">Slot</span>
          </span>
        </Link>

        <nav className="hidden md:flex items-center gap-3">
          <NavLink to="/" end className={navLinkClass}>
            Arenas
          </NavLink>
          <NavLink to="/book" className={navLinkClass}>
            Book Slot
          </NavLink>
          {!isOwner && (
            <NavLink to="/dashboard" className={navLinkClass}>
              My Bookings
            </NavLink>
          )}
        </nav>

        <div className="hidden md:flex items-center gap-3">
          <Link
            to={isOwner ? "/admin" : "/dashboard"}
            className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/5 backdrop-blur-md border border-white/10 hover:border-[#22c55e]/40 text-sm text-zinc-200 transition"
          >
            {isOwner ? (
              <ShieldCheck className="w-4 h-4 text-[#4ade80]" />
            ) : (
              <User className="w-4 h-4 text-[#4ade80]" />
            )}
            <span>{user?.name}</span>
          </Link>
          <button
            onClick={handleLogout}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-sm font-medium text-zinc-400 hover:text-white hover:bg-white/5 transition"
          >
            <LogOut className="w-4 h-4" />
            <span>Logout</span>
          </button>
        </div>

        <button
          onClick={() => setMobileOpen((prev) => !prev)}
          className="md:hidden p-2 rounded-lg text-zinc-400 hover:bg-white/5"
          aria-label="Toggle navigation menu"
        >
          {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="md:hidden bg-zinc-950/90 backdrop-blur-xl border-t border-white/10 px-4 py-4 space-y-3">
          <Link
            to="/"
            onClick={() => setMobileOpen(false)}
            className="block text-sm font-medium text-zinc-200 py-1.5"
          >
            Arenas
          </Link>
          <Link
            to="/book"
            onClick={() => setMobileOpen(false)}
            className="block text-sm font-medium text-zinc-200 py-1.5"
          >
            Book Slot
          </Link>
          <Link
            to={isOwner ? "/admin" : "/dashboard"}
            onClick={() => setMobileOpen(false)}
            className="block text-sm font-medium text-[#4ade80] py-1.5"
          >
            {isOwner ? "Admin Portal" : "My Bookings"}
          </Link>
          <button
            onClick={handleLogout}
            className="w-full text-left flex items-center gap-2 text-sm font-medium text-rose-400 py-1.5"
          >
            <LogOut className="w-4 h-4" />
            Logout
          </button>
        </div>
      )}
    </header>
  );
}

export default Navbar;
