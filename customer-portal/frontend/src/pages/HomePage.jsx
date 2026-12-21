import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Search,
  Sparkles,
  ArrowRight,
  Flame,
  MapPin,
  SlidersHorizontal,
} from "lucide-react";
import api, { getErrorMessage } from "../api/client";
import { useLocationContext } from "../context/LocationContext";
import FoodPinCard from "../components/FoodPinCard";
import RestaurantCard from "../components/RestaurantCard";
import { MasonrySkeleton } from "../components/LoadingSpinner";

const TRENDING_COLLECTIONS = [
  {
    title: "Artisan Wood-Fired",
    subtitle: "Blistered sourdough & burrata",
    image:
      "https://images.unsplash.com/photo-1574071318508-1cdbab80d002?auto=format&fit=crop&w=700&q=80",
  },
  {
    title: "Cozy Autumn Bowls",
    subtitle: "Slow-simmered broths & ramen",
    image:
      "https://images.unsplash.com/photo-1569718212165-3a8278d5f624?auto=format&fit=crop&w=700&q=80",
  },
  {
    title: "Morning Bakery",
    subtitle: "Pistachio croissants & matcha",
    image:
      "https://images.unsplash.com/photo-1555507036-ab1f4038808a?auto=format&fit=crop&w=700&q=80",
  },
  {
    title: "Sweet Indulgence",
    subtitle: "Tiramisu, gelato & churros",
    image:
      "https://images.unsplash.com/photo-1571877227200-a0d98ea607e9?auto=format&fit=crop&w=700&q=80",
  },
];

export default function HomePage() {
  const { locations, selectedCity, updateCity, apiCityParam } = useLocationContext();
  const navigate = useNavigate();

  const [categories, setCategories] = useState([]);
  const [popularRestaurants, setPopularRestaurants] = useState([]);
  const [foods, setFoods] = useState([]);

  const [selectedCategory, setSelectedCategory] = useState("all");
  const [selectedCollection, setSelectedCollection] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [vegOnly, setVegOnly] = useState(false);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    const fetchDiscoveryData = async () => {
      setLoading(true);
      setError("");
      try {
        const [catRes, restRes, foodRes] = await Promise.all([
          api.get("/api/categories"),
          api.get("/api/restaurants", {
            params: {
              city: apiCityParam || undefined,
              popular_only: true,
            },
          }),
          api.get("/api/foods", {
            params: {
              city: apiCityParam || undefined,
              category: selectedCategory !== "all" ? selectedCategory : undefined,
              collection: selectedCollection || undefined,
              search: searchInput.trim() || undefined,
              vegetarian_only: vegOnly || undefined,
            },
          }),
        ]);

        if (!active) return;
        setCategories(catRes.data);
        setPopularRestaurants(restRes.data);
        setFoods(foodRes.data);
      } catch (err) {
        if (active) setError(getErrorMessage(err, "Unable to load curated food feed."));
      } finally {
        if (active) setLoading(false);
      }
    };

    fetchDiscoveryData();
    return () => {
      active = false;
    };
  }, [apiCityParam, selectedCategory, selectedCollection, vegOnly, searchInput]);

  const handleHeroSearch = (e) => {
    e.preventDefault();
    const el = document.getElementById("recommended-dishes");
    if (el) el.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-12 space-y-14">
      {/* Editorial Hero & Promotional Banner */}
      <section className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-peach via-cream-card to-peach-deep/60 border border-espresso/10 shadow-pin">
        <div className="grid lg:grid-cols-12 gap-8 items-center p-6 sm:p-10 lg:p-12">
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-cream-card/90 border border-terracotta/20 text-xs font-semibold text-terracotta-dark shadow-sm">
              <Sparkles className="w-3.5 h-3.5 text-terracotta" />
              Editorial Food Discovery &amp; Delivery
            </div>

            <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl font-semibold text-espresso leading-[1.08] tracking-tight">
              Craveable plates,{" "}
              <span className="text-terracotta italic font-medium">curated</span> for your table.
            </h1>

            <p className="text-base sm:text-lg text-cocoa max-w-xl leading-relaxed">
              Explore neighborhood sourdough pizzerias, slow-simmered ramen bars, and French
              patisseries—pinned like your favorite moodboard and delivered warm to your door.
            </p>

            {/* Location + Search bar */}
            <form
              onSubmit={handleHeroSearch}
              className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 bg-cream-card p-2 rounded-3xl sm:rounded-full border border-espresso/10 shadow-md max-w-2xl"
            >
              <div className="flex items-center gap-2 px-3.5 py-2 sm:border-r border-espresso/10">
                <MapPin className="w-4 h-4 text-terracotta shrink-0" />
                <select
                  aria-label="Filter by neighborhood"
                  value={selectedCity}
                  onChange={(e) => updateCity(e.target.value)}
                  className="bg-transparent text-sm font-semibold text-espresso focus:outline-none cursor-pointer"
                >
                  {locations.map((loc) => (
                    <option key={loc} value={loc}>
                      {loc}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex-1 flex items-center gap-2 px-3 py-1.5">
                <Search className="w-4 h-4 text-clay shrink-0" />
                <input
                  type="text"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Search burrata pizza, birria tacos, matcha..."
                  className="w-full bg-transparent text-sm text-espresso placeholder:text-clay focus:outline-none"
                />
              </div>

              <button
                type="submit"
                className="px-6 py-2.5 rounded-full bg-terracotta hover:bg-terracotta-dark text-cream-card text-sm font-semibold transition shadow-sm shrink-0"
              >
                Explore Plates
              </button>
            </form>

            {/* Promo Banner Strip */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => navigate("/restaurants")}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-espresso text-cream-card text-xs font-semibold hover:bg-cocoa transition"
              >
                Browse All Restaurants <ArrowRight className="w-3.5 h-3.5" />
              </button>
              <span className="text-xs font-medium text-cocoa bg-cream-card/80 px-3.5 py-2 rounded-full border border-espresso/10">
                Weekend Feature: Fresh pastries from $1.49 delivery
              </span>
            </div>
          </div>

          {/* Right Editorial Collage */}
          <div className="lg:col-span-5 grid grid-cols-2 gap-4">
            <div className="space-y-4">
              <Link
                to="/restaurants/1"
                className="block rounded-3xl overflow-hidden aspect-[4/5] shadow-pin hover:scale-[1.02] transition-transform"
              >
                <img
                  src="https://images.unsplash.com/photo-1574071318508-1cdbab80d002?auto=format&fit=crop&w=700&q=80"
                  alt="Artisan wood-fired burrata pizza"
                  className="w-full h-full object-cover"
                />
              </Link>
              <div className="rounded-3xl bg-cream-card/90 p-4 border border-espresso/10 shadow-sm">
                <p className="text-[11px] font-bold uppercase tracking-wider text-terracotta">
                  Chef&apos;s Pick
                </p>
                <p className="font-serif text-base font-semibold text-espresso mt-0.5">
                  Burrata &amp; Hot Honey Pie
                </p>
              </div>
            </div>

            <div className="space-y-4 pt-6">
              <div className="rounded-3xl bg-terracotta text-cream-card p-4 shadow-pin">
                <p className="text-xs font-semibold opacity-90">Curated Kitchens</p>
                <p className="font-serif text-2xl font-semibold mt-1">20+ Dishes</p>
                <p className="text-xs opacity-85 mt-1">Freshly photographed &amp; made to order</p>
              </div>
              <Link
                to="/restaurants/4"
                className="block rounded-3xl overflow-hidden aspect-[4/5] shadow-pin hover:scale-[1.02] transition-transform"
              >
                <img
                  src="https://images.unsplash.com/photo-1515823064-d6e0c04616a7?auto=format&fit=crop&w=700&q=80"
                  alt="Iced Strawberry Matcha Latte"
                  className="w-full h-full object-cover"
                />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Food Categories Strip */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-espresso">
              Explore by Mood &amp; Category
            </h2>
            <p className="text-sm text-cocoa mt-0.5">
              Tap a category to filter the Pinterest dish board below
            </p>
          </div>
          {(selectedCategory !== "all" || selectedCollection || vegOnly || searchInput) && (
            <button
              type="button"
              onClick={() => {
                setSelectedCategory("all");
                setSelectedCollection("");
                setVegOnly(false);
                setSearchInput("");
              }}
              className="text-xs font-semibold text-terracotta hover:text-terracotta-dark underline"
            >
              Reset filters
            </button>
          )}
        </div>

        <div className="flex items-center gap-3 overflow-x-auto no-scrollbar pb-2">
          <button
            type="button"
            onClick={() => setSelectedCategory("all")}
            className={`shrink-0 px-5 py-2.5 rounded-full text-sm font-semibold border transition ${
              selectedCategory === "all"
                ? "bg-terracotta text-cream-card border-terracotta shadow-sm"
                : "bg-cream-card text-espresso border-espresso/10 hover:bg-peach/60"
            }`}
          >
            All Cravings
          </button>

          {categories.map((cat) => {
            const active = selectedCategory === cat.slug;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(active ? "all" : cat.slug)}
                className={`shrink-0 inline-flex items-center gap-2.5 pl-1.5 pr-4 py-1.5 rounded-full text-sm font-semibold border transition ${
                  active
                    ? "bg-terracotta text-cream-card border-terracotta shadow-sm"
                    : "bg-cream-card text-espresso border-espresso/10 hover:bg-peach/60"
                }`}
              >
                <img
                  src={cat.image_url}
                  alt={cat.name}
                  className="w-7 h-7 rounded-full object-cover"
                />
                <span>{cat.name}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Trending Food Collections */}
      <section className="space-y-5">
        <div className="flex items-end justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-terracotta">
              Curated Boards
            </p>
            <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-espresso mt-1">
              Trending Food Collections
            </h2>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {TRENDING_COLLECTIONS.map((col) => {
            const isSelected = selectedCollection === col.title;
            return (
              <button
                key={col.title}
                type="button"
                onClick={() => {
                  setSelectedCollection(isSelected ? "" : col.title);
                  const el = document.getElementById("recommended-dishes");
                  if (el) el.scrollIntoView({ behavior: "smooth" });
                }}
                className={`group relative text-left rounded-3xl overflow-hidden aspect-[4/3] shadow-pin transition-all duration-300 hover:-translate-y-1 ${
                  isSelected ? "ring-4 ring-terracotta" : ""
                }`}
              >
                <img
                  src={col.image}
                  alt={col.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-espresso/85 via-espresso/25 to-transparent" />
                <div className="absolute bottom-4 left-4 right-4 text-cream-card">
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-peach-deep">
                    <Flame className="w-3 h-3" /> Collection
                  </span>
                  <h3 className="font-serif text-xl font-semibold mt-0.5">{col.title}</h3>
                  <p className="text-xs text-cream/85">{col.subtitle}</p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Popular Restaurants */}
      <section className="space-y-5">
        <div className="flex items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-terracotta">
              Neighborhood Favorites
            </p>
            <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-espresso mt-1">
              Popular Restaurants {apiCityParam ? `in ${apiCityParam}` : ""}
            </h2>
          </div>

          <Link
            to="/restaurants"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-terracotta hover:text-terracotta-dark transition shrink-0"
          >
            View all <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        {popularRestaurants.length === 0 && !loading ? (
          <div className="rounded-3xl bg-cream-card border border-espresso/10 p-8 text-center text-cocoa">
            No popular restaurants found for {selectedCity}. Try selecting &ldquo;All Areas&rdquo;.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {popularRestaurants.slice(0, 6).map((rest) => (
              <RestaurantCard key={rest.id} restaurant={rest} />
            ))}
          </div>
        )}
      </section>

      {/* Pinterest-Style Masonry Recommended Dishes */}
      <section id="recommended-dishes" className="space-y-6 scroll-mt-24">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-terracotta">
              Pinterest Food Board
            </p>
            <h2 className="font-serif text-2xl sm:text-3xl font-semibold text-espresso mt-1">
              {selectedCollection ? `${selectedCollection} Dishes` : "Recommended Dishes"}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setVegOnly((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold border transition ${
                vegOnly
                  ? "bg-emerald-700 text-white border-emerald-700"
                  : "bg-cream-card text-cocoa border-espresso/10 hover:bg-peach/50"
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              Vegetarian Only
            </button>
          </div>
        </div>

        {error && (
          <div className="rounded-2xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {loading ? (
          <MasonrySkeleton count={8} />
        ) : foods.length === 0 ? (
          <div className="rounded-3xl bg-cream-card border border-espresso/10 p-10 text-center space-y-3">
            <p className="font-serif text-xl text-espresso">No dishes matched your filters</p>
            <p className="text-sm text-cocoa">
              Try clearing your search or switching back to All Cravings.
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedCategory("all");
                setSelectedCollection("");
                setVegOnly(false);
                setSearchInput("");
              }}
              className="px-5 py-2 rounded-full bg-terracotta text-cream-card text-sm font-semibold"
            >
              Show All Dishes
            </button>
          </div>
        ) : (
          <div className="columns-1 sm:columns-2 lg:columns-3 xl:columns-4 gap-6">
            {foods.map((item) => (
              <FoodPinCard key={item.id} item={item} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
