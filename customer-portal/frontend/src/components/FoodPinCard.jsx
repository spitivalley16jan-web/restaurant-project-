import { useState } from "react";
import { Link } from "react-router-dom";
import { Plus, Leaf, Clock, Sparkles, Check } from "lucide-react";
import { useCart } from "../context/CartContext";

const ASPECT_MAP = {
  tall: "aspect-[3/4]",
  portrait: "aspect-[4/5]",
  square: "aspect-square",
};

export default function FoodPinCard({ item, showRestaurant = true }) {
  const { addToCart } = useCart();
  const [adding, setAdding] = useState(false);
  const [justAdded, setJustAdded] = useState(false);

  const aspectClass = ASPECT_MAP[item.card_aspect] || "aspect-[4/5]";

  const handleQuickAdd = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (adding) return;
    setAdding(true);
    const ok = await addToCart(item, 1, false);
    setAdding(false);
    if (ok) {
      setJustAdded(true);
      setTimeout(() => setJustAdded(false), 1400);
    }
  };

  return (
    <article className="break-inside-avoid mb-6 group bg-cream-card rounded-3xl overflow-hidden border border-espresso/10 shadow-pin hover:shadow-pin-hover transition-all duration-300 hover:-translate-y-1">
      <Link to={`/restaurants/${item.restaurant_id}`} className="block relative overflow-hidden">
        <div className={`w-full ${aspectClass} bg-peach/40 overflow-hidden`}>
          <img
            src={item.image_url}
            alt={item.name}
            loading="lazy"
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ease-out"
          />
        </div>

        {/* Soft gradient overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-espresso/60 via-transparent to-transparent opacity-80 group-hover:opacity-95 transition-opacity" />

        {/* Top badges */}
        <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2">
          {item.collection_tag ? (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-cream/90 backdrop-blur-sm text-espresso shadow-sm">
              <Sparkles className="w-3 h-3 text-terracotta" />
              {item.collection_tag}
            </span>
          ) : (
            <span />
          )}

          {item.is_vegetarian && (
            <span
              title="Vegetarian"
              className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-[11px] font-semibold bg-emerald-50/95 text-emerald-800 shadow-sm"
            >
              <Leaf className="w-3 h-3" />
              Veg
            </span>
          )}
        </div>

        {/* Bottom price + Quick Add */}
        <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2">
          <span className="px-3 py-1 rounded-full bg-cream-card/95 backdrop-blur-sm text-sm font-bold text-espresso shadow-sm">
            ${Number(item.price).toFixed(2)}
          </span>

          <button
            type="button"
            onClick={handleQuickAdd}
            disabled={adding}
            aria-label={`Add ${item.name} to cart`}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold shadow-md transition-all ${
              justAdded
                ? "bg-emerald-600 text-white"
                : "bg-terracotta hover:bg-terracotta-dark text-cream-card"
            }`}
          >
            {justAdded ? (
              <>
                <Check className="w-3.5 h-3.5" />
                Added
              </>
            ) : (
              <>
                <Plus className="w-3.5 h-3.5" />
                {adding ? "Adding..." : "Add"}
              </>
            )}
          </button>
        </div>
      </Link>

      <div className="p-4">
        <Link to={`/restaurants/${item.restaurant_id}`} className="block">
          <h3 className="font-serif text-lg font-semibold text-espresso leading-snug group-hover:text-terracotta transition-colors">
            {item.name}
          </h3>
        </Link>

        <p className="mt-1.5 text-xs text-cocoa line-clamp-2 leading-relaxed">
          {item.description}
        </p>

        <div className="mt-3 pt-3 border-t border-espresso/10 flex items-center justify-between text-xs text-clay">
          {showRestaurant && item.restaurant_name ? (
            <Link
              to={`/restaurants/${item.restaurant_id}`}
              className="font-semibold text-terracotta-dark hover:underline truncate max-w-[65%]"
            >
              {item.restaurant_name}
            </Link>
          ) : (
            <span className="font-medium text-cocoa">{item.category_name}</span>
          )}

          <span className="inline-flex items-center gap-1 shrink-0">
            <Clock className="w-3.5 h-3.5 text-terracotta" />
            {item.prep_time_min}m prep
          </span>
        </div>
      </div>
    </article>
  );
}
