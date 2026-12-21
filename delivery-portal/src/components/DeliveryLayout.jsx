import { useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  ClipboardList,
  Navigation,
  History,
  Wallet,
  User,
  LogOut,
  Bike,
  Menu,
  X,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import StatusBadge from "./StatusBadge";

const NAV_ITEMS = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/assignments", label: "Assignments", icon: ClipboardList },
  { to: "/active", label: "Active Delivery", icon: Navigation },
  { to: "/history", label: "History", icon: History },
  { to: "/earnings", label: "Earnings", icon: Wallet },
  { to: "/profile", label: "Profile", icon: User },
];

export default function DeliveryLayout() {
  const { partner, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    showToast("Signed out of Delivery Partner Portal", "info");
    navigate("/login");
  };

  const navLinkClass = ({ isActive }) =>
    `flex items-center gap-2.5 px-3.5 py-2 rounded-full text-xs sm:text-sm font-semibold transition whitespace-nowrap ${
      isActive
        ? "bg-terracotta text-white shadow-sm"
        : "text-cocoa hover:bg-peach/60 hover:text-espresso"
    }`;

  return (
    <div className="min-h-screen bg-cream flex flex-col">
      {/* Minimal Top Navigation */}
      <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-espresso/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="w-9 h-9 rounded-full bg-terracotta text-white flex items-center justify-center shadow-sm">
              <Bike className="w-4 h-4" />
            </span>
            <div>
              <p className="font-serif text-lg font-semibold text-espresso leading-none">
                Savora Rider
              </p>
              <p className="text-[10px] font-semibold uppercase tracking-widest text-terracotta mt-0.5">
                Delivery Partner
              </p>
            </div>
          </div>

          <nav className="hidden lg:flex items-center gap-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink key={item.to} to={item.to} end={item.end} className={navLinkClass}>
                  <Icon className="w-4 h-4" />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </nav>

          <div className="flex items-center gap-2.5">
            {partner && (
              <div className="hidden sm:flex items-center gap-2">
                <StatusBadge
                  status={partner.approval_status === "approved" ? (partner.is_available ? "online" : "offline") : partner.approval_status}
                />
              </div>
            )}

            <button
              type="button"
              onClick={handleLogout}
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-espresso hover:bg-cocoa text-white text-xs font-semibold transition"
            >
              <LogOut className="w-3.5 h-3.5" /> Logout
            </button>

            <button
              type="button"
              onClick={() => setMenuOpen((o) => !o)}
              aria-label="Toggle navigation"
              className="lg:hidden p-2 rounded-full bg-cream border border-espresso/10 text-espresso"
            >
              {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {menuOpen && (
          <div className="lg:hidden px-4 pb-4 pt-2 border-t border-espresso/10 bg-white space-y-2 animate-fade-up">
            <div className="flex flex-wrap gap-2">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    onClick={() => setMenuOpen(false)}
                    className={navLinkClass}
                  >
                    <Icon className="w-4 h-4" />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </div>
            <div className="pt-2 border-t border-espresso/10 flex items-center justify-between">
              <span className="text-xs font-semibold text-cocoa">{partner?.full_name}</span>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-espresso text-white text-xs font-semibold"
              >
                <LogOut className="w-3.5 h-3.5" /> Logout
              </button>
            </div>
          </div>
        )}
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        <Outlet />
      </main>
    </div>
  );
}
