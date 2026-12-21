import { useCallback, useEffect, useState } from "react";
import {
  CheckCircle2,
  XCircle,
  ChefHat,
  PackageCheck,
  Eye,
  MapPin,
  CreditCard,
  Clock,
} from "lucide-react";
import api, { getErrorMessage } from "../api/client";
import { useToast } from "../context/ToastContext";
import StatusBadge from "../components/StatusBadge";
import Modal from "../components/Modal";
import ConfirmDialog from "../components/ConfirmDialog";
import LoadingSpinner from "../components/LoadingSpinner";
import { inputClass } from "../components/FormField";

const ORDER_TABS = [
  { key: "all", label: "All Orders" },
  { key: "incoming", label: "Incoming (Pending / Confirmed)" },
  { key: "preparing", label: "Preparing" },
  { key: "ready_for_pickup", label: "Ready for Pickup" },
  { key: "completed", label: "Completed / Dispatched" },
  { key: "cancelled", label: "Cancelled" },
];

export default function OrdersPage() {
  const { showToast } = useToast();
  const [orders, setOrders] = useState([]);
  const [activeTab, setActiveTab] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [selectedOrder, setSelectedOrder] = useState(null);
  const [acceptTarget, setAcceptTarget] = useState(null);
  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectReason, setRejectReason] = useState("Kitchen is at capacity right now.");
  const [actionBusy, setActionBusy] = useState(false);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await api.get("/api/restaurant/orders", {
        params: { status: activeTab !== "all" ? activeTab : undefined },
      });
      setOrders(res.data);
    } catch (err) {
      setError(getErrorMessage(err, "Failed to load restaurant orders."));
    } finally {
      setLoading(false);
    }
  }, [activeTab]);

  useEffect(() => {
    loadOrders();
  }, [loadOrders]);

  const updateOrderInList = (updated) => {
    setOrders((prev) => prev.map((o) => (o.id === updated.id ? updated : o)));
    if (selectedOrder?.id === updated.id) {
      setSelectedOrder(updated);
    }
  };

  const handleConfirmAccept = async () => {
    if (!acceptTarget) return;
    setActionBusy(true);
    try {
      const res = await api.post(`/api/restaurant/orders/${acceptTarget.id}/accept`);
      updateOrderInList(res.data);
      showToast(`Order ${res.data.order_number} accepted!`, "success");
      setAcceptTarget(null);
    } catch (err) {
      showToast(getErrorMessage(err, "Could not accept order."), "error");
    } finally {
      setActionBusy(false);
    }
  };

  const handleConfirmReject = async () => {
    if (!rejectTarget) return;
    setActionBusy(true);
    try {
      const res = await api.post(`/api/restaurant/orders/${rejectTarget.id}/reject`, {
        reason: rejectReason,
      });
      updateOrderInList(res.data);
      showToast(`Order ${res.data.order_number} rejected.`, "info");
      setRejectTarget(null);
    } catch (err) {
      showToast(getErrorMessage(err, "Could not reject order."), "error");
    } finally {
      setActionBusy(false);
    }
  };

  const handleMarkPreparing = async (order) => {
    setActionBusy(true);
    try {
      const res = await api.post(`/api/restaurant/orders/${order.id}/prepare`);
      updateOrderInList(res.data);
      showToast(`Order ${res.data.order_number} marked as preparing.`, "success");
    } catch (err) {
      showToast(getErrorMessage(err, "Could not update order status."), "error");
    } finally {
      setActionBusy(false);
    }
  };

  const handleMarkReady = async (order) => {
    setActionBusy(true);
    try {
      const res = await api.post(`/api/restaurant/orders/${order.id}/ready`);
      updateOrderInList(res.data);
      showToast(`Order ${res.data.order_number} is ready for pickup!`, "success");
    } catch (err) {
      showToast(getErrorMessage(err, "Could not mark order ready."), "error");
    } finally {
      setActionBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-terracotta">
          Kitchen Operations
        </p>
        <h1 className="font-serif text-3xl font-semibold text-espresso mt-1">Order Management</h1>
        <p className="text-sm text-cocoa mt-1">
          Accept or reject incoming orders, track preparation, and signal when dishes are ready for
          pickup.
        </p>
      </div>

      {/* Status Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        {ORDER_TABS.map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setActiveTab(tab.key)}
            className={`px-4 py-2 rounded-full text-xs font-semibold border transition ${
              activeTab === tab.key
                ? "bg-terracotta text-white border-terracotta shadow-sm"
                : "bg-white text-cocoa border-espresso/10 hover:bg-peach/50"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {error && (
        <div className="rounded-2xl bg-red-50 border border-red-200 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <LoadingSpinner label="Loading kitchen orders..." />
      ) : orders.length === 0 ? (
        <div className="bg-white rounded-3xl border border-espresso/10 p-12 text-center text-cocoa">
          No orders in this view right now.
        </div>
      ) : (
        <div className="bg-white rounded-3xl border border-espresso/10 shadow-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-cream/60 text-[11px] font-bold uppercase tracking-wider text-clay border-b border-espresso/10">
                  <th className="py-3.5 px-6">Order ID</th>
                  <th className="py-3.5 px-4">Customer</th>
                  <th className="py-3.5 px-4">Items</th>
                  <th className="py-3.5 px-4">Total</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-6 text-right">Kitchen Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-espresso/10 text-sm">
                {orders.map((order) => (
                  <tr key={order.id} className="hover:bg-cream/40 transition">
                    <td className="py-3.5 px-6">
                      <p className="font-bold text-espresso">{order.order_number}</p>
                      <p className="text-[11px] text-clay">
                        {new Date(order.created_at).toLocaleString()}
                      </p>
                    </td>
                    <td className="py-3.5 px-4 text-cocoa font-medium">{order.customer_name}</td>
                    <td className="py-3.5 px-4 text-xs text-espresso max-w-xs">
                      {order.items.map((i) => `${i.quantity}x ${i.food_name}`).join(", ")}
                    </td>
                    <td className="py-3.5 px-4 font-bold text-terracotta-dark">
                      ${Number(order.total_amount).toFixed(2)}
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusBadge status={order.status} />
                    </td>
                    <td className="py-3.5 px-6">
                      <div className="flex items-center justify-end gap-2 flex-wrap">
                        {order.status === "pending" && (
                          <>
                            <button
                              type="button"
                              onClick={() => setAcceptTarget(order)}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" /> Accept
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setRejectTarget(order);
                                setRejectReason("Kitchen is at capacity right now.");
                              }}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-xs font-semibold"
                            >
                              <XCircle className="w-3.5 h-3.5" /> Reject
                            </button>
                          </>
                        )}

                        {order.status === "confirmed" && (
                          <>
                            <button
                              type="button"
                              disabled={actionBusy}
                              onClick={() => handleMarkPreparing(order)}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-terracotta hover:bg-terracotta-dark text-white text-xs font-semibold"
                            >
                              <ChefHat className="w-3.5 h-3.5" /> Mark Preparing
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setRejectTarget(order);
                                setRejectReason("Ingredient unavailable.");
                              }}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-xs font-semibold"
                            >
                              <XCircle className="w-3.5 h-3.5" /> Reject
                            </button>
                          </>
                        )}

                        {order.status === "preparing" && (
                          <button
                            type="button"
                            disabled={actionBusy}
                            onClick={() => handleMarkReady(order)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold"
                          >
                            <PackageCheck className="w-3.5 h-3.5" /> Ready for Pickup
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => setSelectedOrder(order)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-cream border border-espresso/10 text-xs font-semibold text-espresso hover:bg-peach/50"
                        >
                          <Eye className="w-3.5 h-3.5" /> Details
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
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
          selectedOrder ? `Placed ${new Date(selectedOrder.created_at).toLocaleString()}` : ""
        }
      >
        {selectedOrder && (
          <div className="space-y-5 text-sm">
            <div className="flex items-center justify-between p-4 rounded-2xl bg-cream border border-espresso/10">
              <span className="text-xs font-semibold text-clay">Order Status</span>
              <StatusBadge status={selectedOrder.status} />
            </div>

            <div className="grid sm:grid-cols-2 gap-3 text-xs">
              <div className="p-3.5 rounded-2xl bg-cream border border-espresso/10 space-y-1">
                <p className="font-semibold text-espresso flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-terracotta" /> Customer &amp; Delivery Note
                </p>
                <p className="font-medium text-espresso">{selectedOrder.customer_name}</p>
                <p className="text-cocoa">{selectedOrder.delivery_address_snapshot}</p>
                {selectedOrder.special_instructions && (
                  <p className="text-terracotta-dark font-medium pt-1">
                    Kitchen note: {selectedOrder.special_instructions}
                  </p>
                )}
              </div>

              <div className="p-3.5 rounded-2xl bg-cream border border-espresso/10 space-y-1">
                <p className="font-semibold text-espresso flex items-center gap-1.5">
                  <CreditCard className="w-4 h-4 text-terracotta" /> Payment Summary (Read-Only)
                </p>
                <p className="text-cocoa capitalize">
                  Method: {(selectedOrder.payment_method || "N/A").replace(/_/g, " ")}
                </p>
                <p className="text-cocoa capitalize">
                  Status: <strong>{selectedOrder.payment_status || "N/A"}</strong>
                </p>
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
              <div className="p-3.5 bg-cream/60 flex justify-between font-bold text-espresso text-sm">
                <span>Order Total</span>
                <span className="text-terracotta-dark">
                  ${Number(selectedOrder.total_amount).toFixed(2)}
                </span>
              </div>
            </div>

            {selectedOrder.status_history?.length > 0 && (
              <div>
                <h4 className="font-semibold text-xs text-espresso flex items-center gap-1.5 mb-2">
                  <Clock className="w-3.5 h-3.5 text-terracotta" /> Status Timeline
                </h4>
                <div className="space-y-2">
                  {selectedOrder.status_history.map((h) => (
                    <div
                      key={h.id}
                      className="p-2.5 rounded-xl bg-cream border border-espresso/10 flex items-center justify-between gap-2 text-xs"
                    >
                      <div>
                        <span className="font-semibold capitalize text-espresso">
                          {h.to_status.replace(/_/g, " ")}
                        </span>
                        {h.note && <span className="text-cocoa"> — {h.note}</span>}
                      </div>
                      <span className="text-[11px] text-clay shrink-0">
                        {new Date(h.created_at).toLocaleTimeString()}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* Accept Confirmation Dialog */}
      <ConfirmDialog
        open={Boolean(acceptTarget)}
        onClose={() => setAcceptTarget(null)}
        onConfirm={handleConfirmAccept}
        title="Accept Incoming Order?"
        message={`Confirm that your kitchen will prepare order ${acceptTarget?.order_number} ($${Number(
          acceptTarget?.total_amount || 0
        ).toFixed(2)}).`}
        confirmLabel="Yes, Accept Order"
        busy={actionBusy}
      />

      {/* Reject Confirmation Dialog */}
      <ConfirmDialog
        open={Boolean(rejectTarget)}
        onClose={() => setRejectTarget(null)}
        onConfirm={handleConfirmReject}
        title="Reject Order?"
        message={`Are you sure you want to reject order ${rejectTarget?.order_number}? This action cannot be undone.`}
        confirmLabel="Confirm Rejection"
        danger
        busy={actionBusy}
      >
        <div>
          <label className="block text-xs font-semibold text-cocoa mb-1">
            Reason for rejecting
          </label>
          <input
            required
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            className={inputClass}
          />
        </div>
      </ConfirmDialog>
    </div>
  );
}
