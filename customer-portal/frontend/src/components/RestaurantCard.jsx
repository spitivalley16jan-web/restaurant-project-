import { Link } from "react-router-dom";
import { Star, Clock, MapPin, ArrowUpRight } from "lucide-react";

export default function RestaurantCard({ restaurant }) {
  return (
    <Link
      to={`/restaurants/${restaurant.id}`}
      className="group block bg-cream-card rounded-3xl overflow-hidden border border-espresso/10 shadow-pin hover:shadow-pin-hover transition-all duration-300 hover:-translate-y-1"
    >
      <div className="relative aspect-[16/10] bg-peach/30 overflow-hidden">
        <img
          src={restaurant.image_url}
          alt={restaurant.name}
          loading="lazy"
          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ease-out"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-espresso/55 via-transparent to-transparent" />

        <div className="absolute top-3 left-3 flex items-center gap-2">
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-cream-card/95 text-xs font-bold text-espresso shadow-sm">
            <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
            {Number(restaurant.rating).toFixed(1)}
            <span className="text-clay font-normal">({restaurant.review_count})</span>
          </span>
          {restaurant.is_popular && (
            <span className="px-2.5 py-1 rounded-full bg-terracotta text-cream-card text-[11px] font-semibold shadow-sm">
              Popular
            </span>
          )}
        </div>

        <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-xs text-cream-card">
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-espresso/75 backdrop-blur-sm font-medium">
            <Clock className="w-3.5 h-3.5 text-peach-deep" />
            {restaurant.delivery_time_min}–{restaurant.delivery_time_max} min
          </span>
          <span className="px-2.5 py-1 rounded-full bg-espresso/75 backdrop-blur-sm font-medium">
            ${Number(restaurant.delivery_fee).toFixed(2)} delivery
          </span>
        </div>
      </div>

      <div className="p-5">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-terracotta">
              {restaurant.cuisine_type}
            </p>
            <h3 className="mt-1 font-serif text-xl font-semibold text-espresso group-hover:text-terracotta transition-colors">
              {restaurant.name}
            </h3>
          </div>
          <span className="w-8 h-8 rounded-full bg-peach/70 text-terracotta-dark flex items-center justify-center shrink-0 group-hover:bg-terracotta group-hover:text-cream-card transition-colors">
            <ArrowUpRight className="w-4 h-4" />
          </span>
        </div>

        <p className="mt-2 text-sm text-cocoa line-clamp-2">{restaurant.description}</p>

        <div className="mt-4 pt-3 border-t border-espresso/10 flex items-center justify-between text-xs text-clay">
          <span className="inline-flex items-center gap-1">
            <MapPin className="w-3.5 h-3.5 text-terracotta" />
            {restaurant.city}
          </span>
          <span>Min. order ${Number(restaurant.minimum_order).toFixed(2)}</span>
        </div>
      </div>
    </Link>
  );
}
