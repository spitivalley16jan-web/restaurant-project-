import { useCallback, useEffect, useState } from "react";
import { Search, Eye, MapPin, CreditCard, Bike } from "lucide-react";
import api, { getErrorMessage } from "../api/client";
import { useToast } from "../context/ToastContext";
import StatusBadge from "../components/StatusBadge";
import Modal from "../components/Modal";
import LoadingSpinner from "../components/LoadingSpinner";

const ORDER_STATUSES = [
  "all",
  "pending",
  "confirmed",
  "preparing",
  "ready_for_pickup",
  "out_for_delivery",
  "delivered",
  "cancelled",
];

const PROGRESS_OPTIONS = [
  "pending",
  "confirmed",
  "preparing",
  "ready_for_pickup",
  "out_for_delivery",
  "delivered",
  "cancelled",
];

export default function OrdersPage() {
  const { showToast } = useToast();
  const [orders, setOrders] = useState([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [selectedOrder, setSelectedOrder] = useState(null);
  const [updatingStatus, setUpdatingStatus] = useState(false);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await api.get("/api/admin/orders", {
        params: {
          search: search.trim() || undefined,
          status: statusFilter !== "all" ? statusFilter : undefined,
        },
      });
      setOrders(res.data);
    } catch (err) {
      setError(getErrorMessage(err, "Failed to load orders."));
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const handleStatusChange = async (orderId, nextStatus) => {
    setUpdatingStatus(true);
    try {
      const res = await api.patch(`/api/admin/orders/${orderId}/status`, {
        status: nextStatus,
      });
      setOrders((prev) => prev.map((o) => (o.id === orderId ? res.data : o)));
      if (selectedOrder?.id === orderId) {
        setSelectedOrder(res.data);
      }
      showToast(
        `Order ${res.data.order_number} updated to ${nextStatus.replace(/_/g, " ")}.`,
        "success"
      );
    } catch (err) {
      showToast(getErrorMessage(err, "Could not update order status."), "error");
    } finally {
      setUpdatingStatus(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-terracotta">Operations</p>
        <h1 className="font-serif text-3xl font-semibold text-espresso mt-1">
          Order Management
        </h1>
        <p className="text-sm text-cocoa mt-1">
          Monitor live order progress, search by order ID, inspect itemized receipts, and update
          delivery states.
        </p>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-3xl p-4 border border-espresso/10 shadow-card space-y-3">
        <div className="relative">
          <Search className="w-4 h-4 text-clay absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by Order ID (SAV-...), customer name, or restaurant..."
            className="w-full pl-10 pr-4 py-2.5 text-sm rounded-2xl bg-cream border border-espresso/10 focus:outline-none focus:ring-2 focus:ring-terracotta/30"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          {ORDER_STATUSES.map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold capitalize border transition ${
                statusFilter === st
                  ? "bg-terracotta text-white border-terracotta"
                  : "bg-cream text-cocoa border-espresso/10 hover:bg-peach/50"
              }`}
            >
              {st.replace(/_/g, " ")}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="rounded-2xl bg-red-50 border border-red-200 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <LoadingSpinner label="Loading marketplace orders..." />
      ) : (
        <div className="bg-white rounded-3xl border border-espresso/10 shadow-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-cream/60 text-[11px] font-bold uppercase tracking-wider text-clay border-b border-espresso/10">
                  <th className="py-3.5 px-6">Order ID</th>
                  <th className="py-3.5 px-4">Customer</th>
                  <th className="py-3.5 px-4">Restaurant</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4">Total</th>
                  <th className="py-3.5 px-4">Progress</th>
                  <th className="py-3.5 px-6 text-right">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-espresso/10 text-sm">
                {orders.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-10 text-center text-clay">
                      No orders found matching your criteria.
                    </td>
                  </tr>
                ) : (
                  orders.map((order) => (
                    <tr key={order.id} className="hover:bg-cream/40 transition">
                      <td className="py-3.5 px-6">
                        <p className="font-bold text-espresso">{order.order_number}</p>
                        <p className="text-[11px] text-clay">
                          {new Date(order.created_at).toLocaleDateString()}
                        </p>
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="font-medium text-espresso">{order.customer_name}</p>
                        <p className="text-xs text-clay">{order.customer_email}</p>
                      </td>
                      <td className="py-3.5 px-4 text-espresso font-medium">
                        {order.restaurant_name}
                      </td>
                      <td className="py-3.5 px-4">
                        <StatusBadge status={order.status} />
                      </td>
                      <td className="py-3.5 px-4 font-bold text-terracotta-dark">
                        ${Number(order.total_amount).toFixed(2)}
                      </td>
                      <td className="py-3.5 px-4">
                        <select
                          aria-label={`Update status for ${order.order_number}`}
                          value={order.status}
                          disabled={updatingStatus}
                          onChange={(e) => handleStatusChange(order.id, e.target.value)}
                          className="px-3 py-1.5 text-xs font-semibold rounded-full bg-cream border border-espresso/15 text-espresso capitalize focus:outline-none"
                        >
                          {PROGRESS_OPTIONS.map((opt) => (
                            <option key={opt} value={opt}>
                              {opt.replace(/_/g, " ")}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-3.5 px-6 text-right">
                        <button
                          type="button"
                          onClick={() => setSelectedOrder(order)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-cream border border-espresso/10 text-xs font-semibold text-espresso hover:bg-peach/50"
                        >
                          <Eye className="w-3.5 h-3.5" /> View
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Order Details Modal */}
      <Modal
        open={Boolean(selectedOrder)}
        onClose={() => setSelectedOrder(null)}
        title={selectedOrder ? `Order ${selectedOrder.order_number}` : "Order Details"}
        subtitle={
          selectedOrder
            ? `${selectedOrder.restaurant_name} · ${new Date(
                selectedOrder.created_at
              ).toLocaleString()}`
            : ""
        }
      >
        {selectedOrder && (
          <div className="space-y-5 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl bg-cream border border-espresso/10">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-clay">Current Status:</span>
                <StatusBadge status={selectedOrder.status} />
              </div>

              <select
                aria-label="Monitor order progress"
                value={selectedOrder.status}
                disabled={updatingStatus}
                onChange={(e) => handleStatusChange(selectedOrder.id, e.target.value)}
                className="px-3.5 py-1.5 text-xs font-semibold rounded-full bg-white border border-espresso/15 capitalize"
              >
                {PROGRESS_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt.replace(/_/g, " ")}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid sm:grid-cols-2 gap-3 text-xs">
              <div className="p-3.5 rounded-2xl bg-cream border border-espresso/10 space-y-1">
                <p className="font-semibold text-espresso flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-terracotta" /> Customer &amp; Delivery Address
                </p>
                <p className="font-medium text-espresso">{selectedOrder.customer_name}</p>
                <p className="text-cocoa">{selectedOrder.delivery_address_snapshot}</p>
                {selectedOrder.special_instructions && (
                  <p className="text-clay italic">Note: {selectedOrder.special_instructions}</p>
                )}
              </div>

              <div className="p-3.5 rounded-2xl bg-cream border border-espresso/10 space-y-2">
                {selectedOrder.payment && (
                  <div>
                    <p className="font-semibold text-espresso flex items-center gap-1.5">
                      <CreditCard className="w-4 h-4 text-terracotta" /> Payment
                    </p>
                    <p className="text-cocoa capitalize mt-0.5">
                      {selectedOrder.payment.method.replace(/_/g, " ")} ·{" "}
                      <strong>{selectedOrder.payment.status}</strong> (
                      {selectedOrder.payment.transaction_reference})
                    </p>
                  </div>
                )}

                {selectedOrder.delivery && (
                  <div className="pt-1 border-t border-espresso/10">
                    <p className="font-semibold text-espresso flex items-center gap-1.5">
                      <Bike className="w-4 h-4 text-terracotta" /> Delivery Partner
                    </p>
                    <p className="text-cocoa">
                      {selectedOrder.delivery.partner_name} ({selectedOrder.delivery.status})
                    </p>
                  </div>
                )}
              </div>
            </div>

            <div className="rounded-2xl border border-espresso/10 divide-y divide-espresso/10">
              {selectedOrder.items.map((item) => (
                <div key={item.id} className="p-3 flex items-center justify-between gap-3 text-xs">
                  <span className="font-medium text-espresso">
                    {item.quantity}x {item.food_name}
                  </span>
                  <span className="font-semibold text-espresso">
                    ${Number(item.line_total).toFixed(2)}
                  </span>
                </div>
              ))}
              <div className="p-3.5 bg-cream/60 space-y-1 text-xs">
                <div className="flex justify-between text-cocoa">
                  <span>Subtotal</span>
                  <span>${Number(selectedOrder.subtotal).toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-cocoa">
                  <span>Delivery Fee</span>
                  <span>${Number(selectedOrder.delivery_fee).toFixed(2)}</span>
                </div>
                <div className="flex justify-between font-bold text-espresso text-sm pt-1">
                  <span>Total</span>
                  <span className="text-terracotta-dark">
                    ${Number(selectedOrder.total_amount).toFixed(2)}
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
