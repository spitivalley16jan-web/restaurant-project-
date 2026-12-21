import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Star,
  Clock,
  MapPin,
  ShoppingBag,
  Plus,
  Leaf,
  Check,
} from "lucide-react";
import api, { getErrorMessage } from "../api/client";
import { useCart } from "../context/CartContext";
import LoadingSpinner from "../components/LoadingSpinner";

export default function RestaurantDetailPage() {
  const { id } = useParams();
  const { cart, addToCart } = useCart();

  const [restaurant, setRestaurant] = useState(null);
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [addingId, setAddingId] = useState(null);
  const [justAddedId, setJustAddedId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    const loadDetail = async () => {
      setLoading(true);
      setError("");
      try {
        const res = await api.get(`/api/restaurants/${id}`);
        if (active) setRestaurant(res.data);
      } catch (err) {
        if (active) setError(getErrorMessage(err, "Unable to load restaurant menu."));
      } finally {
        if (active) setLoading(false);
      }
    };
    loadDetail();
    return () => {
      active = false;
    };
  }, [id]);

  const filteredItems = useMemo(() => {
    if (!restaurant) return [];
    if (selectedCategory === "all") return restaurant.food_items;
    return restaurant.food_items.filter((i) => String(i.category_id) === String(selectedCategory));
  }, [restaurant, selectedCategory]);

  const cartQtyMap = useMemo(() => {
    const map = {};
    for (const item of cart.items || []) {
      map[item.food_item_id] = item.quantity;
    }
    return map;
  }, [cart.items]);

  const handleAdd = async (foodItem) => {
    setAddingId(foodItem.id);
    const ok = await addToCart(foodItem, 1, false, restaurant);
    setAddingId(null);
    if (ok) {
      setJustAddedId(foodItem.id);
      setTimeout(() => setJustAddedId(null), 1200);
    }
  };

  if (loading) return <LoadingSpinner label="Setting the table..." />;

  if (error || !restaurant) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center space-y-4">
        <p className="text-red-700 font-medium">{error || "Restaurant not found."}</p>
        <Link
          to="/restaurants"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-terracotta text-cream-card text-sm font-semibold"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Restaurants
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-10">
      <Link
        to="/restaurants"
        className="inline-flex items-center gap-2 text-sm font-semibold text-cocoa hover:text-terracotta transition"
      >
        <ArrowLeft className="w-4 h-4" /> Back to all restaurants
      </Link>

      {/* Restaurant Editorial Banner */}
      <section className="rounded-[2rem] overflow-hidden bg-cream-card border border-espresso/10 shadow-pin">
        <div className="relative h-60 sm:h-80 bg-peach/40">
          <img
            src={restaurant.banner_url}
            alt={restaurant.name}
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-espresso/85 via-espresso/30 to-transparent" />
          <div className="absolute bottom-6 left-6 right-6 text-cream-card flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <span className="inline-block px-3 py-1 rounded-full bg-terracotta text-xs font-semibold tracking-wide">
                {restaurant.cuisine_type}
              </span>
              <h1 className="font-serif text-3xl sm:text-5xl font-semibold mt-2">
                {restaurant.name}
              </h1>
              <p className="mt-2 text-sm text-cream/90 max-w-2xl">{restaurant.description}</p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <span className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-cream-card text-espresso text-xs font-bold shadow">
                <Star className="w-4 h-4 fill-amber-400 text-amber-500" />
                {Number(restaurant.rating).toFixed(1)} ({restaurant.review_count})
              </span>
              <span className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-cream-card/90 text-espresso text-xs font-semibold shadow">
                <Clock className="w-4 h-4 text-terracotta" />
                {restaurant.delivery_time_min}–{restaurant.delivery_time_max} min
              </span>
            </div>
          </div>
        </div>

        <div className="px-6 py-4 bg-cream-card flex flex-wrap items-center justify-between gap-4 text-xs sm:text-sm text-cocoa">
          <div className="flex flex-wrap items-center gap-5">
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-terracotta" />
              {restaurant.address}
            </span>
            <span>Delivery fee: ${Number(restaurant.delivery_fee).toFixed(2)}</span>
            <span>Minimum order: ${Number(restaurant.minimum_order).toFixed(2)}</span>
          </div>

          {cart.item_count > 0 && cart.restaurant?.id === restaurant.id && (
            <Link
              to="/cart"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-terracotta text-cream-card text-xs font-semibold hover:bg-terracotta-dark transition"
            >
              <ShoppingBag className="w-4 h-4" />
              View Cart ({cart.item_count} · ${cart.subtotal})
            </Link>
          )}
        </div>
      </section>

      {/* Menu Category Filter Tabs */}
      <section className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-espresso">
            Menu Highlights
          </h2>

          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
            <button
              type="button"
              onClick={() => setSelectedCategory("all")}
              className={`shrink-0 px-4 py-2 rounded-full text-xs font-semibold border transition ${
                selectedCategory === "all"
                  ? "bg-terracotta text-cream-card border-terracotta"
                  : "bg-cream-card text-cocoa border-espresso/10 hover:bg-peach/50"
              }`}
            >
              All Dishes ({restaurant.food_items.length})
            </button>
            {restaurant.categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(String(cat.id))}
                className={`shrink-0 px-4 py-2 rounded-full text-xs font-semibold border transition ${
                  String(selectedCategory) === String(cat.id)
                    ? "bg-terracotta text-cream-card border-terracotta"
                    : "bg-cream-card text-cocoa border-espresso/10 hover:bg-peach/50"
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>
        </div>

        {/* Menu Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredItems.map((item) => {
            const inCartQty = cartQtyMap[item.id] || 0;
            const isAdded = justAddedId === item.id;
            return (
              <div
                key={item.id}
                className="group bg-cream-card rounded-3xl overflow-hidden border border-espresso/10 shadow-pin hover:shadow-pin-hover transition-all duration-300 flex flex-col"
              >
                <div className="relative aspect-[4/3] overflow-hidden bg-peach/30">
                  <img
                    src={item.image_url}
                    alt={item.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute top-3 left-3 flex items-center gap-2">
                    <span className="px-2.5 py-1 rounded-full bg-cream-card/90 text-[11px] font-semibold text-espresso">
                      {item.category_name}
                    </span>
                    {item.is_vegetarian && (
                      <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-emerald-50/95 text-emerald-800 text-[11px] font-semibold">
                        <Leaf className="w-3 h-3" /> Veg
                      </span>
                    )}
                  </div>
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <h3 className="font-serif text-xl font-semibold text-espresso">
                        {item.name}
                      </h3>
                      <span className="text-base font-bold text-terracotta-dark shrink-0">
                        ${Number(item.price).toFixed(2)}
                      </span>
                    </div>
                    <p className="mt-2 text-sm text-cocoa leading-relaxed">{item.description}</p>
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-espresso/10">
                    <span className="text-xs text-clay inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-terracotta" />
                      {item.prep_time_min} min prep
                    </span>

                    <button
                      type="button"
                      onClick={() => handleAdd(item)}
                      disabled={addingId === item.id}
                      className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold transition shadow-sm ${
                        isAdded
                          ? "bg-emerald-600 text-white"
                          : "bg-terracotta hover:bg-terracotta-dark text-cream-card"
                      }`}
                    >
                      {isAdded ? (
                        <>
                          <Check className="w-3.5 h-3.5" /> Added
                        </>
                      ) : (
                        <>
                          <Plus className="w-3.5 h-3.5" />
                          {addingId === item.id
                            ? "Adding..."
                            : inCartQty > 0
                            ? `Add More (${inCartQty} in cart)`
                            : "Add to Cart"}
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
