import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Package,
  Clock,
  CheckCircle2,
  XCircle,
  ChevronDown,
  ChevronUp,
  MapPin,
  CreditCard,
} from "lucide-react";
import api, { getErrorMessage } from "../api/client";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import LoadingSpinner from "../components/LoadingSpinner";

const STATUS_BADGE = {
  pending: "bg-amber-100 text-amber-800 border-amber-200",
  confirmed: "bg-peach text-terracotta-dark border-terracotta/25",
  preparing: "bg-orange-100 text-orange-800 border-orange-200",
  ready_for_pickup: "bg-indigo-100 text-indigo-800 border-indigo-200",
  out_for_delivery: "bg-sky-100 text-sky-800 border-sky-200",
  delivered: "bg-emerald-100 text-emerald-800 border-emerald-200",
  cancelled: "bg-stone-200 text-stone-700 border-stone-300",
};

export default function OrdersPage() {
  const { isAuthenticated, authLoading } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [orders, setOrders] = useState([]);
  const [expandedId, setExpandedId] = useState(null);
  const [cancellingId, setCancellingId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      navigate("/login?redirect=/orders");
    }
  }, [authLoading, isAuthenticated, navigate]);

  const fetchOrders = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await api.get("/api/orders");
      setOrders(res.data);
      if (res.data.length > 0) setExpandedId(res.data[0].id);
    } catch (err) {
      setError(getErrorMessage(err, "Failed to load your order history."));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isAuthenticated) {
      fetchOrders();
    }
  }, [isAuthenticated]);

  const handleCancelOrder = async (orderId) => {
    setCancellingId(orderId);
    try {
      const res = await api.post(`/api/orders/${orderId}/cancel`);
      setOrders((prev) => prev.map((o) => (o.id === orderId ? res.data : o)));
      showToast(`Order ${res.data.order_number} cancelled.`, "info");
    } catch (err) {
      showToast(getErrorMessage(err, "Unable to cancel this order."), "error");
    } finally {
      setCancellingId(null);
    }
  };

  if (authLoading || loading) return <LoadingSpinner label="Loading your order history..." />;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-terracotta">
          Order Tracking
        </p>
        <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-espresso mt-1">
          My Orders
        </h1>
        <p className="text-sm text-cocoa mt-1">
          View order statuses, full receipts, and cancel eligible orders.
        </p>
      </div>

      {error && (
        <div className="rounded-2xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {orders.length === 0 ? (
        <div className="rounded-3xl bg-cream-card border border-espresso/10 p-12 text-center space-y-4">
          <div className="w-14 h-14 rounded-full bg-peach mx-auto flex items-center justify-center text-terracotta">
            <Package className="w-7 h-7" />
          </div>
          <h2 className="font-serif text-2xl text-espresso">No orders placed yet</h2>
          <p className="text-sm text-cocoa max-w-md mx-auto">
            Once you place an order, you can track its status and review itemized receipts right
            here.
          </p>
          <Link
            to="/restaurants"
            className="inline-block px-6 py-3 rounded-full bg-terracotta text-cream-card text-sm font-semibold"
          >
            Explore Restaurants
          </Link>
        </div>
      ) : (
        <div className="space-y-5">
          {orders.map((order) => {
            const isExpanded = expandedId === order.id;
            const badgeClass =
              STATUS_BADGE[order.status] || "bg-cream-dark text-espresso border-espresso/10";
            return (
              <div
                key={order.id}
                className="rounded-3xl bg-cream-card border border-espresso/10 shadow-pin overflow-hidden"
              >
                <div className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="text-xs font-bold tracking-wider uppercase text-clay">
                        {order.order_number}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 px-3 py-0.5 rounded-full text-xs font-semibold border capitalize ${badgeClass}`}
                      >
                        {order.status === "cancelled" ? (
                          <XCircle className="w-3.5 h-3.5" />
                        ) : order.status === "delivered" ? (
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        ) : (
                          <Clock className="w-3.5 h-3.5" />
                        )}
                        {order.status.replace(/_/g, " ")}
                      </span>
                    </div>

                    <h2 className="font-serif text-xl font-semibold text-espresso">
                      {order.restaurant_name}
                    </h2>
                    <p className="text-xs text-clay">
                      Placed on {new Date(order.created_at).toLocaleString()}
                    </p>
                  </div>

                  <div className="flex items-center justify-between sm:justify-end gap-4">
                    <div className="sm:text-right">
                      <p className="text-xs text-clay">Total paid</p>
                      <p className="text-lg font-bold text-terracotta-dark">
                        ${Number(order.total_amount).toFixed(2)}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => setExpandedId(isExpanded ? null : order.id)}
                      className="inline-flex items-center gap-1 px-4 py-2 rounded-full bg-cream border border-espresso/10 text-xs font-semibold text-espresso hover:bg-peach/40 transition"
                    >
                      {isExpanded ? (
                        <>
                          Hide <ChevronUp className="w-4 h-4" />
                        </>
                      ) : (
                        <>
                          Details <ChevronDown className="w-4 h-4" />
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {isExpanded && (
                  <div className="px-5 sm:px-6 pb-6 pt-4 border-t border-espresso/10 bg-cream/50 space-y-5 animate-fade-up">
                    <div className="grid sm:grid-cols-2 gap-4 text-xs sm:text-sm">
                      <div className="rounded-2xl bg-cream-card p-4 border border-espresso/10 space-y-1">
                        <p className="font-semibold text-espresso flex items-center gap-1.5">
                          <MapPin className="w-4 h-4 text-terracotta" /> Delivery Address
                        </p>
                        <p className="text-cocoa leading-relaxed">
                          {order.delivery_address_snapshot}
                        </p>
                        {order.special_instructions && (
                          <p className="text-clay italic pt-1">
                            Note: {order.special_instructions}
                          </p>
                        )}
                      </div>

                      {order.payment && (
                        <div className="rounded-2xl bg-cream-card p-4 border border-espresso/10 space-y-1">
                          <p className="font-semibold text-espresso flex items-center gap-1.5">
                            <CreditCard className="w-4 h-4 text-terracotta" /> Payment Details
                          </p>
                          <p className="text-cocoa capitalize">
                            Method: {order.payment.method.replace(/_/g, " ")}
                          </p>
                          <p className="text-cocoa capitalize">
                            Status: <strong>{order.payment.status}</strong>
                          </p>
                          <p className="text-xs text-clay">
                            Ref: {order.payment.transaction_reference}
                          </p>
                        </div>
                      )}
                    </div>

                    <div className="rounded-2xl bg-cream-card border border-espresso/10 divide-y divide-espresso/10">
                      {order.items.map((item) => (
                        <div
                          key={item.id}
                          className="p-3.5 flex items-center justify-between gap-3 text-sm"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            {item.food_image_url && (
                              <img
                                src={item.food_image_url}
                                alt={item.food_name}
                                className="w-11 h-11 rounded-xl object-cover shrink-0"
                              />
                            )}
                            <div className="min-w-0">
                              <p className="font-semibold text-espresso truncate">
                                {item.quantity}x {item.food_name}
                              </p>
                              <p className="text-xs text-clay">
                                ${Number(item.unit_price).toFixed(2)} each
                              </p>
                            </div>
                          </div>
                          <span className="font-semibold text-espresso shrink-0">
                            ${Number(item.line_total).toFixed(2)}
                          </span>
                        </div>
                      ))}
                      <div className="p-3.5 space-y-1 text-xs sm:text-sm bg-cream/40">
                        <div className="flex justify-between text-cocoa">
                          <span>Subtotal</span>
                          <span>${Number(order.subtotal).toFixed(2)}</span>
                        </div>
                        <div className="flex justify-between text-cocoa">
                          <span>Delivery Fee</span>
                          <span>${Number(order.delivery_fee).toFixed(2)}</span>
                        </div>
                        <div className="flex justify-between font-bold text-espresso pt-1">
                          <span>Order Total</span>
                          <span>${Number(order.total_amount).toFixed(2)}</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3">
                      {order.restaurant_id && (
                        <Link
                          to={`/restaurants/${order.restaurant_id}`}
                          className="text-xs font-semibold text-terracotta hover:underline"
                        >
                          Visit {order.restaurant_name} Menu
                        </Link>
                      )}

                      {order.can_cancel && (
                        <button
                          type="button"
                          disabled={cancellingId === order.id}
                          onClick={() => handleCancelOrder(order.id)}
                          className="px-4 py-2 rounded-full bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-xs font-semibold transition"
                        >
                          {cancellingId === order.id ? "Cancelling..." : "Cancel Order"}
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
