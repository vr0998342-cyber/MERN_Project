import { Clock, Mail, Phone } from "lucide-react";
import { useClub } from "../context/ClubContext";

function Footer() {
  const { club } = useClub();

  return (
    <footer className="relative z-10 bg-zinc-950/40 backdrop-blur-2xl text-zinc-500 border-t border-white/10 mt-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
        <div className="font-medium text-zinc-400">
          © {new Date().getFullYear()} {club.clubName}
        </div>
        <div className="flex flex-wrap items-center gap-5">
          <span className="flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-[#4ade80]" />
            {club.openingHours?.openTime || "06:00"} –{" "}
            {club.openingHours?.closeTime || "23:00"}
          </span>
          <span className="flex items-center gap-1.5">
            <Phone className="w-3.5 h-3.5 text-[#4ade80]" />
            {club.contact?.phone || "+91 98765 43210"}
          </span>
          <span className="flex items-center gap-1.5">
            <Mail className="w-3.5 h-3.5 text-[#4ade80]" />
            {club.contact?.email || "concierge@arenaslot.com"}
          </span>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
