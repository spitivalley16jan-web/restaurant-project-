import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  MapPin,
  Plus,
  CreditCard,
  Banknote,
  CheckCircle2,
  ShieldCheck,
  ArrowLeft,
} from "lucide-react";
import api, { getErrorMessage } from "../api/client";
import { useAuth } from "../context/AuthContext";
import { useCart } from "../context/CartContext";
import { useToast } from "../context/ToastContext";
import LoadingSpinner from "../components/LoadingSpinner";

export default function CheckoutPage() {
  const { user, isAuthenticated, authLoading } = useAuth();
  const { cart, fetchServerCart } = useCart();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [addresses, setAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState(null);
  const [paymentMethod, setPaymentMethod] = useState("cash_on_delivery");
  const [specialInstructions, setSpecialInstructions] = useState("");
  const [demoCardNumber, setDemoCardNumber] = useState("4242 •••• •••• 4242");

  const [showNewAddress, setShowNewAddress] = useState(false);
  const [newAddress, setNewAddress] = useState({
    label: "Home",
    recipient_name: user?.full_name || "",
    phone: user?.phone || "",
    street_address: "",
    city: "Downtown",
    postal_code: "",
    delivery_instructions: "",
    is_default: true,
  });

  const [loadingAddresses, setLoadingAddresses] = useState(true);
  const [savingAddress, setSavingAddress] = useState(false);
  const [placingOrder, setPlacingOrder] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      navigate("/login?redirect=/checkout");
    }
  }, [authLoading, isAuthenticated, navigate]);

  useEffect(() => {
    if (!isAuthenticated) return;
    let active = true;
    const loadAddresses = async () => {
      setLoadingAddresses(true);
      try {
        const res = await api.get("/api/addresses");
        if (!active) return;
        setAddresses(res.data);
        const def = res.data.find((a) => a.is_default) || res.data[0];
        if (def) setSelectedAddressId(def.id);
        else setShowNewAddress(true);
      } catch (err) {
        if (active) setError(getErrorMessage(err, "Failed to load saved addresses."));
      } finally {
        if (active) setLoadingAddresses(false);
      }
    };
    loadAddresses();
  }, [isAuthenticated]);

  const handleSaveAddress = async (e) => {
    e.preventDefault();
    setSavingAddress(true);
    setError("");
    try {
      const res = await api.post("/api/addresses", newAddress);
      setAddresses((prev) => [res.data, ...prev]);
      setSelectedAddressId(res.data.id);
      setShowNewAddress(false);
      showToast("Delivery address added", "success");
    } catch (err) {
      setError(getErrorMessage(err, "Could not save address."));
    } finally {
      setSavingAddress(false);
    }
  };

  const handlePlaceOrder = async (e) => {
    e.preventDefault();
    if (!selectedAddressId) {
      setError("Please select or add a delivery address.");
      return;
    }

    setPlacingOrder(true);
    setError("");
    try {
      const res = await api.post("/api/orders/checkout", {
        address_id: selectedAddressId,
        payment_method: paymentMethod,
        special_instructions: specialInstructions,
        demo_card_last4: paymentMethod === "demo_online" ? "4242" : null,
      });
      await fetchServerCart();
      showToast(`Order ${res.data.order_number} placed!`, "success", 5000);
      navigate("/orders");
    } catch (err) {
      const msg = getErrorMessage(err, "Unable to complete checkout.");
      setError(msg);
      showToast(msg, "error");
    } finally {
      setPlacingOrder(false);
    }
  };

  if (authLoading || loadingAddresses) {
    return <LoadingSpinner label="Preparing checkout..." />;
  }

  if (!cart.items || cart.items.length === 0) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="font-serif text-3xl font-semibold text-espresso">Your cart is empty</h1>
        <p className="text-sm text-cocoa">Add dishes to your cart before proceeding to checkout.</p>
        <Link
          to="/restaurants"
          className="inline-block px-6 py-3 rounded-full bg-terracotta text-cream-card text-sm font-semibold"
        >
          Browse Restaurants
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <Link
        to="/cart"
        className="inline-flex items-center gap-2 text-sm font-semibold text-cocoa hover:text-terracotta"
      >
        <ArrowLeft className="w-4 h-4" /> Back to Cart
      </Link>

      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-terracotta">Final Step</p>
        <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-espresso mt-1">
          Checkout &amp; Delivery
        </h1>
      </div>

      {error && (
        <div className="rounded-2xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="grid lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 space-y-6">
          {/* Step 1: Delivery Address */}
          <section className="rounded-3xl bg-cream-card border border-espresso/10 p-6 shadow-pin space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-serif text-2xl font-semibold text-espresso flex items-center gap-2">
                <MapPin className="w-5 h-5 text-terracotta" /> Delivery Address
              </h2>
              <button
                type="button"
                onClick={() => setShowNewAddress((s) => !s)}
                className="inline-flex items-center gap-1 text-xs font-semibold text-terracotta hover:text-terracotta-dark"
              >
                <Plus className="w-4 h-4" /> {showNewAddress ? "Cancel" : "Add New Address"}
              </button>
            </div>

            {addresses.length > 0 && (
              <div className="grid sm:grid-cols-2 gap-3">
                {addresses.map((addr) => {
                  const selected = selectedAddressId === addr.id;
                  return (
                    <button
                      key={addr.id}
                      type="button"
                      onClick={() => setSelectedAddressId(addr.id)}
                      className={`text-left p-4 rounded-2xl border transition ${
                        selected
                          ? "border-terracotta bg-peach/45 ring-2 ring-terracotta/25"
                          : "border-espresso/10 bg-cream hover:bg-peach/20"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold uppercase tracking-wider text-terracotta-dark">
                          {addr.label}
                        </span>
                        {selected && <CheckCircle2 className="w-4 h-4 text-terracotta" />}
                      </div>
                      <p className="font-semibold text-sm text-espresso mt-1">
                        {addr.recipient_name}
                      </p>
                      <p className="text-xs text-cocoa mt-0.5">{addr.street_address}</p>
                      <p className="text-xs text-cocoa">
                        {addr.city}, {addr.postal_code}
                      </p>
                      <p className="text-xs text-clay mt-1">{addr.phone}</p>
                    </button>
                  );
                })}
              </div>
            )}

            {showNewAddress && (
              <form
                onSubmit={handleSaveAddress}
                className="pt-4 border-t border-espresso/10 grid grid-cols-1 sm:grid-cols-2 gap-3"
              >
                <input
                  required
                  placeholder="Label (e.g. Home, Work)"
                  value={newAddress.label}
                  onChange={(e) => setNewAddress({ ...newAddress, label: e.target.value })}
                  className="px-3.5 py-2.5 text-sm rounded-2xl bg-cream border border-espresso/10"
                />
                <input
                  required
                  placeholder="Recipient full name"
                  value={newAddress.recipient_name}
                  onChange={(e) =>
                    setNewAddress({ ...newAddress, recipient_name: e.target.value })
                  }
                  className="px-3.5 py-2.5 text-sm rounded-2xl bg-cream border border-espresso/10"
                />
                <input
                  required
                  placeholder="Phone number"
                  value={newAddress.phone}
                  onChange={(e) => setNewAddress({ ...newAddress, phone: e.target.value })}
                  className="px-3.5 py-2.5 text-sm rounded-2xl bg-cream border border-espresso/10"
                />
                <input
                  required
                  placeholder="City / Neighborhood"
                  value={newAddress.city}
                  onChange={(e) => setNewAddress({ ...newAddress, city: e.target.value })}
                  className="px-3.5 py-2.5 text-sm rounded-2xl bg-cream border border-espresso/10"
                />
                <input
                  required
                  placeholder="Street address & apartment"
                  value={newAddress.street_address}
                  onChange={(e) =>
                    setNewAddress({ ...newAddress, street_address: e.target.value })
                  }
                  className="sm:col-span-2 px-3.5 py-2.5 text-sm rounded-2xl bg-cream border border-espresso/10"
                />
                <input
                  required
                  placeholder="Postal code"
                  value={newAddress.postal_code}
                  onChange={(e) => setNewAddress({ ...newAddress, postal_code: e.target.value })}
                  className="px-3.5 py-2.5 text-sm rounded-2xl bg-cream border border-espresso/10"
                />
                <input
                  placeholder="Delivery instructions (optional)"
                  value={newAddress.delivery_instructions}
                  onChange={(e) =>
                    setNewAddress({ ...newAddress, delivery_instructions: e.target.value })
                  }
                  className="px-3.5 py-2.5 text-sm rounded-2xl bg-cream border border-espresso/10"
                />
                <div className="sm:col-span-2 flex justify-end">
                  <button
                    type="submit"
                    disabled={savingAddress}
                    className="px-5 py-2 rounded-full bg-espresso text-cream-card text-xs font-semibold hover:bg-cocoa transition"
                  >
                    {savingAddress ? "Saving..." : "Save Address"}
                  </button>
                </div>
              </form>
            )}
          </section>

          {/* Step 2: Payment Method & Notes */}
          <section className="rounded-3xl bg-cream-card border border-espresso/10 p-6 shadow-pin space-y-4">
            <h2 className="font-serif text-2xl font-semibold text-espresso">Payment Method</h2>

            <div className="grid sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setPaymentMethod("cash_on_delivery")}
                className={`p-4 rounded-2xl border text-left flex items-start gap-3 transition ${
                  paymentMethod === "cash_on_delivery"
                    ? "border-terracotta bg-peach/45 ring-2 ring-terracotta/25"
                    : "border-espresso/10 bg-cream hover:bg-peach/20"
                }`}
              >
                <Banknote className="w-5 h-5 text-terracotta shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-espresso">Cash on Delivery</p>
                  <p className="text-xs text-cocoa mt-0.5">Pay when your meal arrives</p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setPaymentMethod("demo_online")}
                className={`p-4 rounded-2xl border text-left flex items-start gap-3 transition ${
                  paymentMethod === "demo_online"
                    ? "border-terracotta bg-peach/45 ring-2 ring-terracotta/25"
                    : "border-espresso/10 bg-cream hover:bg-peach/20"
                }`}
              >
                <CreditCard className="w-5 h-5 text-terracotta shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-espresso">Demo Online Payment</p>
                  <p className="text-xs text-cocoa mt-0.5">Instant simulated card checkout</p>
                </div>
              </button>
            </div>

            {paymentMethod === "demo_online" && (
              <div className="rounded-2xl bg-peach/35 border border-terracotta/20 p-4 space-y-3 animate-fade-up">
                <p className="text-xs font-semibold text-terracotta-dark flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4" /> Simulated Demo Card (No real charge)
                </p>
                <div className="grid sm:grid-cols-3 gap-2.5">
                  <input
                    type="text"
                    value={demoCardNumber}
                    onChange={(e) => setDemoCardNumber(e.target.value)}
                    aria-label="Demo card number"
                    className="sm:col-span-2 px-3 py-2 text-xs rounded-xl bg-cream-card border border-espresso/10"
                  />
                  <input
                    type="text"
                    defaultValue="09/29"
                    aria-label="Demo expiry date"
                    className="px-3 py-2 text-xs rounded-xl bg-cream-card border border-espresso/10"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-cocoa mb-1.5">
                Special Kitchen / Rider Notes (Optional)
              </label>
              <textarea
                rows={2}
                value={specialInstructions}
                onChange={(e) => setSpecialInstructions(e.target.value)}
                placeholder="Extra chili oil on the side, no cutlery needed..."
                className="w-full px-3.5 py-2.5 text-sm rounded-2xl bg-cream border border-espresso/10 focus:outline-none focus:ring-2 focus:ring-terracotta/30"
              />
            </div>
          </section>
        </div>

        {/* Order Summary */}
        <aside className="lg:col-span-5 rounded-3xl bg-cream-card border border-espresso/10 p-6 shadow-pin space-y-5 sticky top-24">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-terracotta">
              {cart.restaurant?.name}
            </p>
            <h2 className="font-serif text-2xl font-semibold text-espresso mt-0.5">
              Order Summary
            </h2>
          </div>

          <div className="space-y-3 max-h-64 overflow-y-auto pr-1">
            {cart.items.map((item) => (
              <div key={item.id} className="flex items-center justify-between gap-3 text-sm">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="w-6 h-6 rounded-full bg-peach text-terracotta-dark text-xs font-bold flex items-center justify-center shrink-0">
                    {item.quantity}x
                  </span>
                  <span className="truncate text-espresso font-medium">{item.name}</span>
                </div>
                <span className="font-semibold text-espresso shrink-0">
                  ${Number(item.line_total).toFixed(2)}
                </span>
              </div>
            ))}
          </div>

          <div className="pt-4 border-t border-espresso/10 space-y-2.5 text-sm">
            <div className="flex justify-between text-cocoa">
              <span>Subtotal</span>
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
            <div className="pt-3 border-t border-espresso/10 flex justify-between text-lg font-bold text-espresso">
              <span>Total</span>
              <span className="text-terracotta-dark">${Number(cart.total_amount).toFixed(2)}</span>
            </div>
          </div>

          <button
            type="button"
            disabled={placingOrder || !selectedAddressId}
            onClick={handlePlaceOrder}
            className="w-full py-3.5 rounded-full bg-terracotta hover:bg-terracotta-dark disabled:opacity-60 text-cream-card text-sm font-semibold transition shadow-md"
          >
            {placingOrder ? "Placing Order..." : `Place Order · $${Number(cart.total_amount).toFixed(2)}`}
          </button>
        </aside>
      </div>
    </div>
  );
}
