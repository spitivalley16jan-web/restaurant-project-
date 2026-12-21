import { useState } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import {
  MapPin,
  Search,
  ShoppingBag,
  User,
  UtensilsCrossed,
  Menu,
  X,
  ClipboardList,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { useLocationContext } from "../context/LocationContext";

export default function Navbar() {
  const { user, isAuthenticated } = useAuth();
  const { cart } = useCart();
  const { locations, selectedCity, updateCity } = useLocationContext();
  const [searchQuery, setSearchQuery] = useState("");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const navigate = useNavigate();

  const handleSearch = (e) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (q) {
      navigate(`/restaurants?search=${encodeURIComponent(q)}`);
    } else {
      navigate("/restaurants");
    }
    setMobileMenuOpen(false);
  };

  const navLinkClass = ({ isActive }) =>
    `text-sm font-medium transition-colors px-3 py-1.5 rounded-full ${
      isActive
        ? "bg-peach text-terracotta-dark font-semibold"
        : "text-cocoa hover:text-espresso hover:bg-cream-dark/70"
    }`;

  return (
    <header className="sticky top-0 z-40 bg-cream/90 backdrop-blur-md border-b border-espresso/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-3">
          {/* Brand */}
          <Link to="/" className="flex items-center gap-2.5 shrink-0 group">
            <span className="w-9 h-9 rounded-full bg-terracotta text-cream-card flex items-center justify-center shadow-sm group-hover:scale-105 transition-transform">
              <UtensilsCrossed className="w-4 h-4" />
            </span>
            <span className="font-serif text-xl font-semibold tracking-tight text-espresso">
              Savora
            </span>
          </Link>

          {/* Location Selector (Desktop) */}
          <div className="hidden md:flex items-center gap-1.5 bg-cream-card border border-espresso/10 rounded-full px-3 py-1.5 shadow-sm">
            <MapPin className="w-4 h-4 text-terracotta shrink-0" />
            <select
              aria-label="Select delivery location"
              value={selectedCity}
              onChange={(e) => updateCity(e.target.value)}
              className="bg-transparent text-xs font-semibold text-espresso focus:outline-none cursor-pointer pr-1"
            >
              {locations.map((loc) => (
                <option key={loc} value={loc}>
                  {loc}
                </option>
              ))}
            </select>
          </div>

          {/* Search Bar (Desktop & Tablet) */}
          <form onSubmit={handleSearch} className="hidden sm:flex flex-1 max-w-md">
            <div className="relative w-full">
              <Search className="w-4 h-4 text-clay absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search dishes, wood-fired pizza, matcha..."
                className="w-full pl-10 pr-4 py-2 text-sm bg-cream-card border border-espresso/10 rounded-full text-espresso placeholder:text-clay focus:outline-none focus:ring-2 focus:ring-terracotta/30 focus:border-terracotta transition"
              />
            </div>
          </form>

          {/* Desktop Navigation & Actions */}
          <nav className="hidden lg:flex items-center gap-1">
            <NavLink to="/" end className={navLinkClass}>
              Discover
            </NavLink>
            <NavLink to="/restaurants" className={navLinkClass}>
              Restaurants
            </NavLink>
            {isAuthenticated && (
              <NavLink to="/orders" className={navLinkClass}>
                My Orders
              </NavLink>
            )}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <Link
              to="/cart"
              aria-label="Shopping cart"
              className="relative inline-flex items-center gap-2 bg-cream-card hover:bg-peach/60 border border-espresso/10 text-espresso rounded-full px-3.5 py-2 text-sm font-semibold transition"
            >
              <ShoppingBag className="w-4 h-4 text-terracotta" />
              <span className="hidden sm:inline">Cart</span>
              {cart.item_count > 0 && (
                <span className="inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 text-xs font-bold rounded-full bg-terracotta text-cream-card">
                  {cart.item_count}
                </span>
              )}
            </Link>

            {isAuthenticated ? (
              <Link
                to="/profile"
                className="hidden sm:inline-flex items-center gap-2 bg-espresso hover:bg-cocoa text-cream-card rounded-full px-4 py-2 text-sm font-medium transition"
              >
                <User className="w-4 h-4" />
                <span className="max-w-[110px] truncate">{user.full_name.split(" ")[0]}</span>
              </Link>
            ) : (
              <Link
                to="/login"
                className="hidden sm:inline-flex items-center gap-2 bg-terracotta hover:bg-terracotta-dark text-cream-card rounded-full px-4 py-2 text-sm font-semibold transition shadow-sm"
              >
                Sign In
              </Link>
            )}

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label="Toggle menu"
              className="lg:hidden p-2 rounded-full bg-cream-card border border-espresso/10 text-espresso"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden py-4 border-t border-espresso/10 space-y-3 animate-fade-up">
            <form onSubmit={handleSearch} className="sm:hidden">
              <div className="relative">
                <Search className="w-4 h-4 text-clay absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search food or restaurants..."
                  className="w-full pl-10 pr-4 py-2 text-sm bg-cream-card border border-espresso/10 rounded-full text-espresso focus:outline-none focus:ring-2 focus:ring-terracotta/30"
                />
              </div>
            </form>

            <div className="flex items-center gap-2 md:hidden bg-cream-card border border-espresso/10 rounded-full px-3 py-2">
              <MapPin className="w-4 h-4 text-terracotta" />
              <select
                aria-label="Select city"
                value={selectedCity}
                onChange={(e) => updateCity(e.target.value)}
                className="bg-transparent text-sm font-medium text-espresso w-full focus:outline-none"
              >
                {locations.map((loc) => (
                  <option key={loc} value={loc}>
                    {loc}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-wrap gap-2">
              <NavLink
                to="/"
                end
                onClick={() => setMobileMenuOpen(false)}
                className={navLinkClass}
              >
                Discover
              </NavLink>
              <NavLink
                to="/restaurants"
                onClick={() => setMobileMenuOpen(false)}
                className={navLinkClass}
              >
                Restaurants
              </NavLink>
              {isAuthenticated ? (
                <>
                  <NavLink
                    to="/orders"
                    onClick={() => setMobileMenuOpen(false)}
                    className={navLinkClass}
                  >
                    <span className="inline-flex items-center gap-1">
                      <ClipboardList className="w-3.5 h-3.5" /> My Orders
                    </span>
                  </NavLink>
                  <NavLink
                    to="/profile"
                    onClick={() => setMobileMenuOpen(false)}
                    className={navLinkClass}
                  >
                    Profile
                  </NavLink>
                </>
              ) : (
                <>
                  <Link
                    to="/login"
                    onClick={() => setMobileMenuOpen(false)}
                    className="px-4 py-1.5 rounded-full bg-terracotta text-cream-card text-sm font-semibold"
                  >
                    Sign In
                  </Link>
                  <Link
                    to="/register"
                    onClick={() => setMobileMenuOpen(false)}
                    className="px-4 py-1.5 rounded-full bg-peach text-terracotta-dark text-sm font-semibold"
                  >
                    Create Account
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
