import { useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  Users,
  Store,
  Tags,
  ShoppingBag,
  Bike,
  BarChart3,
  UserCog,
  LogOut,
  Menu,
  X,
  UtensilsCrossed,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";

const NAV_ITEMS = [
  { to: "/", label: "Dashboard", icon: LayoutDashboard, end: true },
  { to: "/customers", label: "Customers", icon: Users },
  { to: "/restaurants", label: "Restaurants", icon: Store },
  { to: "/categories", label: "Food Categories", icon: Tags },
  { to: "/orders", label: "Orders", icon: ShoppingBag },
  { to: "/delivery-partners", label: "Delivery Partners", icon: Bike },
  { to: "/reports", label: "Reports", icon: BarChart3 },
  { to: "/profile", label: "Admin Profile", icon: UserCog },
];

export default function AdminLayout() {
  const { admin, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    showToast("Signed out of Admin Console", "info");
    navigate("/login");
  };

  const linkClass = ({ isActive }) =>
    `flex items-center gap-3 px-4 py-2.5 rounded-2xl text-sm font-semibold transition ${
      isActive
        ? "bg-terracotta text-white shadow-sm"
        : "text-cocoa hover:bg-peach/60 hover:text-espresso"
    }`;

  const SidebarContent = () => (
    <div className="flex flex-col h-full p-5">
      <div className="flex items-center gap-3 px-2 pb-6 border-b border-espresso/10">
        <span className="w-10 h-10 rounded-2xl bg-terracotta text-white flex items-center justify-center shadow-sm">
          <UtensilsCrossed className="w-5 h-5" />
        </span>
        <div>
          <p className="font-serif text-xl font-semibold text-espresso leading-none">Savora</p>
          <p className="text-[11px] font-semibold uppercase tracking-widest text-terracotta mt-1">
            Admin Studio
          </p>
        </div>
      </div>

      <nav className="flex-1 mt-6 space-y-1.5 overflow-y-auto">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={() => setSidebarOpen(false)}
              className={linkClass}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="pt-4 border-t border-espresso/10 space-y-3">
        <div className="px-3 py-2.5 rounded-2xl bg-cream border border-espresso/10">
          <p className="text-xs font-bold text-espresso truncate">{admin?.full_name}</p>
          <p className="text-[11px] text-clay truncate">{admin?.email}</p>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-2xl bg-espresso hover:bg-cocoa text-white text-xs font-semibold transition"
        >
          <LogOut className="w-4 h-4" /> Log Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-cream flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-68 shrink-0 bg-white border-r border-espresso/10 sticky top-0 h-screen">
        <div className="w-64 h-full">
          <SidebarContent />
        </div>
      </aside>

      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-espresso/40 backdrop-blur-sm"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative z-10 w-72 bg-white h-full shadow-2xl">
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              aria-label="Close sidebar"
              className="absolute top-4 right-4 p-2 rounded-full hover:bg-cream text-clay"
            >
              <X className="w-5 h-5" />
            </button>
            <SidebarContent />
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 bg-cream/90 backdrop-blur-md border-b border-espresso/10 px-4 sm:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open menu"
              className="lg:hidden p-2 rounded-xl bg-white border border-espresso/10 text-espresso"
            >
              <Menu className="w-5 h-5" />
            </button>
            <p className="text-xs font-semibold uppercase tracking-widest text-clay">
              Marketplace Administration
            </p>
          </div>

          <div className="flex items-center gap-3">
            <NavLink
              to="/profile"
              className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-espresso/10 text-xs font-semibold text-espresso hover:bg-peach/40 transition"
            >
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              {admin?.full_name || "Administrator"}
            </NavLink>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
