import { Outlet } from "react-router-dom";
import { Megaphone } from "lucide-react";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import { useClub } from "../context/ClubContext";
import { resolveImageUrl, handleImageError } from "../utils/media";

function CustomerLayout() {
  const { club } = useClub();

  return (
    <div className="min-h-screen flex flex-col glass-backdrop text-zinc-100 relative">
      {/* Softly blurred translucent background layer */}
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <img
          src={resolveImageUrl(club.heroImage)}
          alt=""
          onError={handleImageError}
          className="w-full h-full object-cover opacity-20 blur-xl scale-105"
        />
        <div className="absolute inset-0 bg-zinc-950/55" />
        <div className="absolute -top-24 -left-24 w-[28rem] h-[28rem] rounded-full bg-[#22c55e]/15 blur-[130px]" />
        <div className="absolute top-1/3 -right-24 w-[26rem] h-[26rem] rounded-full bg-emerald-400/12 blur-[140px]" />
        <div className="absolute -bottom-24 left-1/3 w-[28rem] h-[28rem] rounded-full bg-zinc-700/25 blur-[130px]" />
      </div>

      {club.announcement?.enabled && club.announcement?.message && (
        <div className="relative z-40 bg-[#22c55e]/85 backdrop-blur-md text-zinc-950 text-xs sm:text-sm font-semibold py-2 px-4 text-center flex items-center justify-center gap-2 border-b border-[#4ade80]/30">
          <Megaphone className="w-4 h-4 shrink-0" />
          <span>{club.announcement.message}</span>
        </div>
      )}
      <Navbar />
      <main className="flex-1 relative z-10">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}

export default CustomerLayout;
