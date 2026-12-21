import { Link, useNavigate } from "react-router-dom";
import {
  Minus,
  Plus,
  Trash2,
  ShoppingBag,
  ArrowRight,
  Store,
  Lock,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import LoadingSpinner from "../components/LoadingSpinner";

export default function CartPage() {
  const { isAuthenticated } = useAuth();
  const { cart, cartLoading, updateQuantity, removeItem, clearCart } = useCart();
  const navigate = useNavigate();

  if (cartLoading) return <LoadingSpinner label="Loading your shopping cart..." />;

  if (!cart.items || cart.items.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center space-y-5">
        <div className="w-16 h-16 rounded-full bg-peach mx-auto flex items-center justify-center text-terracotta">
          <ShoppingBag className="w-8 h-8" />
        </div>
        <h1 className="font-serif text-3xl font-semibold text-espresso">Your cart is empty</h1>
        <p className="text-cocoa max-w-md mx-auto text-sm">
          Explore our Pinterest-inspired food board or pick a neighborhood restaurant to start
          curating your meal.
        </p>
        <div className="flex flex-wrap justify-center gap-3 pt-2">
          <Link
            to="/"
            className="px-6 py-3 rounded-full bg-terracotta hover:bg-terracotta-dark text-cream-card text-sm font-semibold transition"
          >
            Discover Dishes
          </Link>
          <Link
            to="/restaurants"
            className="px-6 py-3 rounded-full bg-cream-card border border-espresso/15 text-espresso text-sm font-semibold hover:bg-peach/40 transition"
          >
            Browse Restaurants
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-terracotta">Your Order</p>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-espresso mt-1">
            Shopping Cart
          </h1>
        </div>

        <button
          type="button"
          onClick={clearCart}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-cocoa hover:text-red-700 transition self-start sm:self-auto"
        >
          <Trash2 className="w-4 h-4" /> Clear Cart
        </button>
      </div>

      {!isAuthenticated && (
        <div className="rounded-3xl bg-peach/60 border border-terracotta/25 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Lock className="w-5 h-5 text-terracotta-dark shrink-0" />
            <p className="text-sm text-espresso">
              Please <strong>sign in or register</strong> before checkout so we can save your
              delivery address and calculate your verified order total.
            </p>
          </div>
          <Link
            to="/login?redirect=/checkout"
            className="px-5 py-2 rounded-full bg-terracotta text-cream-card text-xs font-semibold shrink-0 text-center"
          >
            Sign In to Checkout
          </Link>
        </div>
      )}

      <div className="grid lg:grid-cols-12 gap-8 items-start">
        {/* Cart Items */}
        <div className="lg:col-span-8 space-y-4">
          {cart.restaurant && (
            <div className="rounded-3xl bg-cream-card border border-espresso/10 p-4 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="w-10 h-10 rounded-2xl bg-peach flex items-center justify-center text-terracotta-dark">
                  <Store className="w-5 h-5" />
                </span>
                <div>
                  <p className="text-xs text-clay">Ordering from</p>
                  <Link
                    to={`/restaurants/${cart.restaurant.id}`}
                    className="font-serif text-lg font-semibold text-espresso hover:text-terracotta"
                  >
                    {cart.restaurant.name}
                  </Link>
                </div>
              </div>
              <Link
                to={`/restaurants/${cart.restaurant.id}`}
                className="text-xs font-semibold text-terracotta hover:underline"
              >
                + Add more items
              </Link>
            </div>
          )}

          {cart.items.map((item) => (
            <div
              key={item.id}
              className="rounded-3xl bg-cream-card border border-espresso/10 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center gap-4 shadow-pin"
            >
              <img
                src={item.image_url}
                alt={item.name}
                className="w-full sm:w-24 h-40 sm:h-24 rounded-2xl object-cover shrink-0 bg-peach/30"
              />

              <div className="flex-1 min-w-0">
                <h3 className="font-serif text-lg font-semibold text-espresso">{item.name}</h3>
                <p className="text-xs text-cocoa line-clamp-2 mt-1">{item.description}</p>
                <p className="text-sm font-semibold text-terracotta-dark mt-2">
                  ${Number(item.unit_price).toFixed(2)} each
                </p>
              </div>

              <div className="flex items-center justify-between sm:justify-end gap-4">
                <div className="inline-flex items-center gap-2 bg-cream border border-espresso/10 rounded-full p-1">
                  <button
                    type="button"
                    aria-label={`Decrease quantity of ${item.name}`}
                    onClick={() => updateQuantity(item.id, item.quantity - 1)}
                    className="w-8 h-8 rounded-full hover:bg-peach flex items-center justify-center text-espresso transition"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="w-6 text-center text-sm font-bold text-espresso">
                    {item.quantity}
                  </span>
                  <button
                    type="button"
                    aria-label={`Increase quantity of ${item.name}`}
                    onClick={() => updateQuantity(item.id, item.quantity + 1)}
                    className="w-8 h-8 rounded-full hover:bg-peach flex items-center justify-center text-espresso transition"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="text-right min-w-[70px]">
                  <p className="text-base font-bold text-espresso">
                    ${Number(item.line_total).toFixed(2)}
                  </p>
                </div>

                <button
                  type="button"
                  aria-label={`Remove ${item.name}`}
                  onClick={() => removeItem(item.id)}
                  className="p-2 rounded-full text-clay hover:text-red-600 hover:bg-red-50 transition"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Summary Card */}
        <aside className="lg:col-span-4 rounded-3xl bg-cream-card border border-espresso/10 p-6 shadow-pin space-y-5 sticky top-24">
          <h2 className="font-serif text-2xl font-semibold text-espresso">Order Summary</h2>

          <div className="space-y-3 text-sm">
            <div className="flex justify-between text-cocoa">
              <span>Items ({cart.item_count})</span>
              <span className="font-semibold text-espresso">
                ${Number(cart.subtotal).toFixed(2)}
              </span>
            </div>
            <div className="flex justify-between text-cocoa">
              <span>Delivery fee</span>
              <span className="font-semibold text-espresso">
                ${Number(cart.delivery_fee).toFixed(2)}
              </span>
            </div>
            <div className="pt-3 border-t border-espresso/10 flex justify-between text-base font-bold text-espresso">
              <span>Total</span>
              <span className="text-terracotta-dark">${Number(cart.total_amount).toFixed(2)}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              if (!isAuthenticated) {
                navigate("/login?redirect=/checkout");
              } else {
                navigate("/checkout");
              }
            }}
            className="w-full inline-flex items-center justify-center gap-2 py-3.5 rounded-full bg-terracotta hover:bg-terracotta-dark text-cream-card text-sm font-semibold transition shadow-md"
          >
            {isAuthenticated ? "Proceed to Checkout" : "Sign In to Checkout"}
            <ArrowRight className="w-4 h-4" />
          </button>
        </aside>
      </div>
    </div>
  );
}
