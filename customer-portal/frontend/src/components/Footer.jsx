import { Link } from "react-router-dom";
import { UtensilsCrossed } from "lucide-react";

export default function Footer() {
  return (
    <footer className="mt-20 border-t border-espresso/10 bg-cream-dark/50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-8">
          <div>
            <Link to="/" className="inline-flex items-center gap-2.5">
              <span className="w-8 h-8 rounded-full bg-terracotta text-cream-card flex items-center justify-center">
                <UtensilsCrossed className="w-4 h-4" />
              </span>
              <span className="font-serif text-xl font-semibold text-espresso">Savora</span>
            </Link>
            <p className="mt-2 text-sm text-cocoa max-w-sm">
              Editorial food discovery & delivery from curated neighborhood kitchens, crafted for
              people who eat with their eyes first.
            </p>
          </div>

          <div className="flex flex-wrap gap-6 text-sm font-medium text-cocoa">
            <Link to="/" className="hover:text-terracotta transition">
              Discover Dishes
            </Link>
            <Link to="/restaurants" className="hover:text-terracotta transition">
              Browse Restaurants
            </Link>
            <Link to="/cart" className="hover:text-terracotta transition">
              Shopping Cart
            </Link>
            <Link to="/orders" className="hover:text-terracotta transition">
              My Orders
            </Link>
            <Link to="/profile" className="hover:text-terracotta transition">
              Profile
            </Link>
          </div>
        </div>

        <div className="mt-8 pt-6 border-t border-espresso/10 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-clay">
          <span>Savora Customer Portal — Multi-Restaurant Food Delivery</span>
          <span>Freshly prepared by local partner kitchens</span>
        </div>
      </div>
    </footer>
  );
}
