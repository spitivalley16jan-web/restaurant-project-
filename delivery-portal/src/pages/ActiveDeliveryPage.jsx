import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Store,
  MapPin,
  Phone,
  PackageCheck,
  Navigation,
  CheckCircle2,
  Clock,
} from "lucide-react";
import api, { getErrorMessage } from "../api/client";
import { useToast } from "../context/ToastContext";
import StatusBadge from "../components/StatusBadge";
import LoadingSpinner from "../components/LoadingSpinner";

const STEPS = [
  { key: "assigned", label: "Accepted" },
  { key: "picked_up", label: "Picked Up" },
  { key: "in_transit", label: "Out for Delivery" },
  { key: "delivered", label: "Delivered" },
];

export default function ActiveDeliveryPage() {
  const { showToast } = useToast();
  const [activeList, setActiveList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState("");

  const loadActive = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await api.get("/api/delivery/active");
      setActiveList(res.data);
    } catch (err) {
      setError(getErrorMessage(err, "Failed to load active deliveries."));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadActive();
  }, []);

  const handleTransition = async (assignmentId, actionPath, successMsg) => {
    setBusyId(assignmentId);
    try {
      const res = await api.post(`/api/delivery/active/${assignmentId}/${actionPath}`);
      showToast(successMsg, "success");
      if (res.data.assignment_status === "delivered") {
        setActiveList((prev) => prev.filter((a) => a.assignment_id !== assignmentId));
      } else {
        setActiveList((prev) =>
          prev.map((a) => (a.assignment_id === assignmentId ? res.data : a))
        );
      }
    } catch (err) {
      showToast(getErrorMessage(err, "Could not update delivery status."), "error");
    } finally {
      setBusyId(null);
    }
  };

  if (loading) return <LoadingSpinner label="Loading active delivery..." />;

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-terracotta">In Progress</p>
        <h1 className="font-serif text-3xl font-semibold text-espresso mt-1">Active Delivery</h1>
        <p className="text-sm text-cocoa mt-1">
          Follow each step in order: pick up from kitchen, head out for delivery, then mark
          delivered.
        </p>
      </div>

      {error && (
        <div className="rounded-2xl bg-red-50 border border-red-200 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {activeList.length === 0 ? (
        <div className="bg-white rounded-3xl border border-espresso/10 p-12 text-center space-y-4">
          <Navigation className="w-10 h-10 text-terracotta mx-auto" />
          <h2 className="font-serif text-2xl text-espresso">No active delivery right now</h2>
          <p className="text-sm text-cocoa max-w-md mx-auto">
            Accept an order from Delivery Assignments to see pickup &amp; customer drop-off details
            here.
          </p>
          <Link
            to="/assignments"
            className="inline-block px-6 py-3 rounded-full bg-terracotta text-white text-sm font-semibold"
          >
            Browse Assignments
          </Link>
        </div>
      ) : (
        <div className="space-y-6">
          {activeList.map((delivery) => {
            const currentIdx = STEPS.findIndex((s) => s.key === delivery.assignment_status);
            const isBusy = busyId === delivery.assignment_id;

            return (
              <div
                key={delivery.assignment_id}
                className="bg-white rounded-3xl p-6 border border-espresso/10 shadow-card space-y-6"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2.5">
                      <span className="text-sm font-bold text-espresso">
                        {delivery.order_number}
                      </span>
                      <StatusBadge status={delivery.assignment_status} />
                    </div>
                    <p className="text-xs text-clay mt-1">
                      Delivery Earnings:{" "}
                      <strong className="text-terracotta-dark">
                        ${Number(delivery.delivery_fee).toFixed(2)}
                      </strong>
                    </p>
                  </div>

                  {/* Step Action Buttons */}
                  <div className="flex flex-wrap gap-2">
                    {delivery.assignment_status === "assigned" && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          handleTransition(
                            delivery.assignment_id,
                            "pickup",
                            `Picked up ${delivery.order_number} from ${delivery.restaurant_name}`
                          )
                        }
                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-terracotta hover:bg-terracotta-dark text-white text-xs sm:text-sm font-semibold transition shadow-sm"
                      >
                        <PackageCheck className="w-4 h-4" />
                        {isBusy ? "Updating..." : "Mark as Picked Up"}
                      </button>
                    )}

                    {delivery.assignment_status === "picked_up" && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          handleTransition(
                            delivery.assignment_id,
                            "out-for-delivery",
                            `${delivery.order_number} is now Out for Delivery!`
                          )
                        }
                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-sky-600 hover:bg-sky-700 text-white text-xs sm:text-sm font-semibold transition shadow-sm"
                      >
                        <Navigation className="w-4 h-4" />
                        {isBusy ? "Updating..." : "Mark Out for Delivery"}
                      </button>
                    )}

                    {delivery.assignment_status === "in_transit" && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          handleTransition(
                            delivery.assignment_id,
                            "deliver",
                            `${delivery.order_number} delivered! +$${Number(
                              delivery.delivery_fee
                            ).toFixed(2)} earned.`
                          )
                        }
                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-semibold transition shadow-sm"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        {isBusy ? "Completing..." : "Mark as Delivered"}
                      </button>
                    )}
                  </div>
                </div>

                {/* Progress Stepper */}
                <div className="grid grid-cols-4 gap-2">
                  {STEPS.map((step, idx) => {
                    const done = idx <= currentIdx;
                    return (
                      <div key={step.key} className="space-y-1.5">
                        <div
                          className={`h-2 rounded-full ${
                            done ? "bg-terracotta" : "bg-cream-dark"
                          }`}
                        />
                        <p
                          className={`text-[11px] font-semibold text-center ${
                            done ? "text-espresso" : "text-clay"
                          }`}
                        >
                          {step.label}
                        </p>
                      </div>
                    );
                  })}
                </div>

                {/* Pickup & Customer Dropoff Details */}
                <div className="grid md:grid-cols-2 gap-4">
                  <div className="p-4 rounded-2xl bg-cream border border-espresso/10 space-y-1.5">
                    <p className="text-xs font-bold uppercase tracking-wider text-terracotta flex items-center gap-1.5">
                      <Store className="w-4 h-4" /> Restaurant Pickup Info
                    </p>
                    <p className="font-serif text-lg font-semibold text-espresso">
                      {delivery.restaurant_name}
                    </p>
                    <p className="text-xs text-cocoa">{delivery.restaurant_address}</p>
                    {delivery.restaurant_phone && (
                      <p className="text-xs text-clay flex items-center gap-1 pt-1">
                        <Phone className="w-3.5 h-3.5" /> {delivery.restaurant_phone}
                      </p>
                    )}
                  </div>

                  <div className="p-4 rounded-2xl bg-cream border border-espresso/10 space-y-1.5">
                    <p className="text-xs font-bold uppercase tracking-wider text-emerald-700 flex items-center gap-1.5">
                      <MapPin className="w-4 h-4" /> Customer Delivery Info
                    </p>
                    <p className="text-base font-semibold text-espresso">
                      {delivery.customer_name}
                    </p>
                    <p className="text-xs text-cocoa leading-relaxed">
                      {delivery.delivery_address}
                    </p>
                    {delivery.special_instructions && (
                      <p className="text-xs text-terracotta-dark font-medium pt-1">
                        Note: {delivery.special_instructions}
                      </p>
                    )}
                  </div>
                </div>

                {/* Order Items */}
                <div className="p-4 rounded-2xl bg-cream/60 border border-espresso/10 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <span className="text-espresso font-medium">
                    <strong>Package ({delivery.item_count} items):</strong>{" "}
                    {delivery.items.map((i) => `${i.quantity}x ${i.food_name}`).join(", ")}
                  </span>
                  {delivery.assigned_at && (
                    <span className="text-clay inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" /> Accepted{" "}
                      {new Date(delivery.assigned_at).toLocaleTimeString()}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
