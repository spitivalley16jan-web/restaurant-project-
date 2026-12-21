import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Search, SlidersHorizontal, Star, Clock, X } from "lucide-react";
import api, { getErrorMessage } from "../api/client";
import { useLocationContext } from "../context/LocationContext";
import RestaurantCard from "../components/RestaurantCard";
import LoadingSpinner from "../components/LoadingSpinner";

export default function RestaurantsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { locations, selectedCity, updateCity, apiCityParam } = useLocationContext();

  const [restaurants, setRestaurants] = useState([]);
  const [categories, setCategories] = useState([]);

  const [search, setSearch] = useState(searchParams.get("search") || "");
  const [category, setCategory] = useState(searchParams.get("category") || "all");
  const [minRating, setMinRating] = useState("");
  const [maxDeliveryTime, setMaxDeliveryTime] = useState("");
  const [sort, setSort] = useState("rating");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const paramSearch = searchParams.get("search") || "";
    setSearch(paramSearch);
  }, [searchParams]);

  useEffect(() => {
    api
      .get("/api/categories")
      .then((res) => setCategories(res.data))
      .catch(() => {});
  }, []);

  useEffect(() => {
    let active = true;
    const loadRestaurants = async () => {
      setLoading(true);
      setError("");
      try {
        const res = await api.get("/api/restaurants", {
          params: {
            search: search.trim() || undefined,
            city: apiCityParam || undefined,
            category: category !== "all" ? category : undefined,
            min_rating: minRating ? Number(minRating) : undefined,
            max_delivery_time: maxDeliveryTime ? Number(maxDeliveryTime) : undefined,
            sort,
          },
        });
        if (active) setRestaurants(res.data);
      } catch (err) {
        if (active) setError(getErrorMessage(err, "Could not load restaurants."));
      } finally {
        if (active) setLoading(false);
      }
    };
    loadRestaurants();
    return () => {
      active = false;
    };
  }, [search, apiCityParam, category, minRating, maxDeliveryTime, sort]);

  const clearFilters = () => {
    setSearch("");
    setCategory("all");
    setMinRating("");
    setMaxDeliveryTime("");
    setSort("rating");
    updateCity("All Areas");
    setSearchParams({});
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-terracotta">
            Curated Kitchens
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-espresso mt-1">
            Explore Restaurants
          </h1>
          <p className="text-sm text-cocoa mt-1">
            Handpicked kitchens with ratings, live delivery estimates, and editorial menus.
          </p>
        </div>
        <span className="text-sm font-medium text-cocoa">
          Showing <strong className="text-espresso">{restaurants.length}</strong> restaurants
        </span>
      </div>

      {/* Filter Toolbar */}
      <div className="bg-cream-card border border-espresso/10 rounded-3xl p-4 sm:p-5 shadow-pin space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-5 relative">
            <Search className="w-4 h-4 text-clay absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search restaurant, cuisine, or dish..."
              className="w-full pl-10 pr-4 py-2.5 text-sm bg-cream border border-espresso/10 rounded-2xl text-espresso focus:outline-none focus:ring-2 focus:ring-terracotta/30"
            />
          </div>

          <div className="md:col-span-2">
            <select
              aria-label="Filter by neighborhood"
              value={selectedCity}
              onChange={(e) => updateCity(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-cream border border-espresso/10 rounded-2xl text-espresso focus:outline-none"
            >
              {locations.map((loc) => (
                <option key={loc} value={loc}>
                  {loc}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <select
              aria-label="Filter by food category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-cream border border-espresso/10 rounded-2xl text-espresso focus:outline-none"
            >
              <option value="all">All Food Categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.slug}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              aria-label="Sort restaurants"
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-cream border border-espresso/10 rounded-2xl text-espresso focus:outline-none"
            >
              <option value="rating">Top Rated</option>
              <option value="delivery_time">Fastest Delivery</option>
              <option value="delivery_fee">Lowest Delivery Fee</option>
            </select>
          </div>
        </div>

        {/* Quick Filter Pills */}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-clay mr-1">
            <SlidersHorizontal className="w-3.5 h-3.5" /> Quick filters:
          </span>

          <button
            type="button"
            onClick={() => setMinRating(minRating === "4.8" ? "" : "4.8")}
            className={`inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full text-xs font-semibold border transition ${
              minRating === "4.8"
                ? "bg-terracotta text-cream-card border-terracotta"
                : "bg-cream text-cocoa border-espresso/10 hover:bg-peach/50"
            }`}
          >
            <Star className="w-3.5 h-3.5" /> 4.8+ Rating
          </button>

          <button
            type="button"
            onClick={() => setMaxDeliveryTime(maxDeliveryTime === "30" ? "" : "30")}
            className={`inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full text-xs font-semibold border transition ${
              maxDeliveryTime === "30"
                ? "bg-terracotta text-cream-card border-terracotta"
                : "bg-cream text-cocoa border-espresso/10 hover:bg-peach/50"
            }`}
          >
            <Clock className="w-3.5 h-3.5" /> Under 30 mins
          </button>

          {(search || category !== "all" || minRating || maxDeliveryTime || selectedCity !== "All Areas") && (
            <button
              type="button"
              onClick={clearFilters}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold text-terracotta hover:bg-peach/40 transition"
            >
              <X className="w-3.5 h-3.5" /> Clear all
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="rounded-2xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <LoadingSpinner label="Finding kitchens near you..." />
      ) : restaurants.length === 0 ? (
        <div className="rounded-3xl bg-cream-card border border-espresso/10 p-12 text-center space-y-3">
          <h2 className="font-serif text-2xl text-espresso">No matching restaurants</h2>
          <p className="text-sm text-cocoa">
            Adjust your filters or search query to see more partner kitchens.
          </p>
          <button
            type="button"
            onClick={clearFilters}
            className="px-5 py-2.5 rounded-full bg-terracotta text-cream-card text-sm font-semibold"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {restaurants.map((rest) => (
            <RestaurantCard key={rest.id} restaurant={rest} />
          ))}
        </div>
      )}
    </div>
  );
}
