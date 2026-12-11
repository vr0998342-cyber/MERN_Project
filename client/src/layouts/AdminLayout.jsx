import { useState } from "react";
import { NavLink, Outlet, Link, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  Trophy,
  Grid2x2,
  CalendarClock,
  ClipboardList,
  Users,
  CreditCard,
  Settings,
  LogOut,
  Menu,
  X,
  ShieldCheck,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useClub } from "../context/ClubContext";
import { resolveImageUrl, handleImageError } from "../utils/media";

const NAV_ITEMS = [
  { to: "/admin", label: "Overview", icon: LayoutDashboard, end: true },
  { to: "/admin/sports", label: "Sports (5)", icon: Trophy },
  { to: "/admin/courts", label: "Courts & Facilities", icon: Grid2x2 },
  { to: "/admin/slots", label: "Slot Schedules", icon: CalendarClock },
  { to: "/admin/bookings", label: "Bookings", icon: ClipboardList },
  { to: "/admin/customers", label: "Customers", icon: Users },
  { to: "/admin/payments", label: "Payments", icon: CreditCard },
  { to: "/admin/settings", label: "Club Settings", icon: Settings },
];

function AdminLayout() {
  const { user, logout } = useAuth();
  const { club } = useClub();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const navClass = ({ isActive }) =>
    `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-all ${
      isActive
        ? "bg-[#22c55e] text-zinc-950 font-bold shadow-[0_0_20px_rgba(34,197,94,0.3)]"
        : "text-zinc-400 hover:bg-white/5 hover:text-zinc-100"
    }`;

  return (
    <div className="min-h-screen glass-backdrop text-zinc-100 flex relative">
      {/* Softly blurred translucent background layer */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <img
          src={resolveImageUrl(club.heroImage)}
          alt=""
          onError={handleImageError}
          className="w-full h-full object-cover opacity-15 blur-xl scale-105"
        />
        <div className="absolute inset-0 bg-zinc-950/60" />
        <div className="absolute -top-24 left-1/4 w-[28rem] h-[28rem] rounded-full bg-[#22c55e]/15 blur-[140px]" />
        <div className="absolute bottom-0 right-1/5 w-[26rem] h-[26rem] rounded-full bg-emerald-400/12 blur-[140px]" />
      </div>

      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Frosted Glass Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-64 bg-zinc-950/45 backdrop-blur-2xl text-zinc-100 flex flex-col border-r border-white/10 transform transition-transform duration-200 lg:static lg:translate-x-0 ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="h-16 px-5 border-b border-white/10 flex items-center justify-between">
          <Link to="/admin" className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#22c55e] text-zinc-950 flex items-center justify-center shadow-[0_0_15px_rgba(34,197,94,0.25)]">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <div className="text-sm font-bold tracking-tight leading-none text-white">
                Arena<span className="text-[#4ade80]">Slot</span>
              </div>
              <div className="text-[10px] uppercase tracking-wider text-zinc-500 mt-0.5">
                Owner Portal
              </div>
            </div>
          </Link>
          <button
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1 text-zinc-400 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setSidebarOpen(false)}
              className={navClass}
            >
              <item.icon className="w-4 h-4 shrink-0" />
              <span>{item.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="p-3 border-t border-white/10">
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-2.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-rose-400 hover:bg-rose-500/10 transition"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0 relative z-10">
        <header className="h-16 bg-zinc-950/40 backdrop-blur-2xl border-b border-white/10 px-4 sm:px-6 flex items-center justify-between sticky top-0 z-30">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg text-zinc-400 hover:bg-zinc-900"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div>
              <p className="text-sm font-bold text-white truncate max-w-[240px] sm:max-w-md">
                {club.clubName}
              </p>
              <p className="text-xs text-zinc-500 hidden sm:block">
                Single-Owner Private Club Management
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="text-right hidden sm:block">
              <p className="text-xs font-semibold text-zinc-200">{user?.name}</p>
              <p className="text-[11px] text-[#4ade80] font-medium">Club Owner</p>
            </div>
            <div className="w-9 h-9 rounded-xl bg-white/5 border border-white/10 text-[#4ade80] flex items-center justify-center font-bold text-sm">
              {user?.name?.charAt(0).toUpperCase() || "O"}
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}

export default AdminLayout;
