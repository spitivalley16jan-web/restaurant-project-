import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Store, MapPin, Package, DollarSign, CheckCircle2, RefreshCw } from "lucide-react";
import api, { getErrorMessage } from "../api/client";
import { useToast } from "../context/ToastContext";
import StatusBadge from "../components/StatusBadge";
import LoadingSpinner from "../components/LoadingSpinner";

export default function AssignmentsPage() {
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [assignments, setAssignments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [acceptingId, setAcceptingId] = useState(null);
  const [error, setError] = useState("");

  const loadAssignments = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await api.get("/api/delivery/assignments");
      setAssignments(res.data);
    } catch (err) {
      setError(getErrorMessage(err, "Unable to load delivery assignments."));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAssignments();
  }, [loadAssignments]);

  const handleAccept = async (order) => {
    setAcceptingId(order.order_id);
    try {
      const res = await api.post(`/api/delivery/assignments/${order.order_id}/accept`);
      showToast(`Accepted ${res.data.order_number}! Head to ${res.data.restaurant_name}.`, "success");
      navigate("/active");
    } catch (err) {
      showToast(getErrorMessage(err, "Could not accept this assignment."), "error");
      await loadAssignments();
    } finally {
      setAcceptingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-terracotta">Dispatch</p>
          <h1 className="font-serif text-3xl font-semibold text-espresso mt-1">
            Delivery Assignments
          </h1>
          <p className="text-sm text-cocoa mt-1">
            Orders ready for pickup from partner kitchens. Accept one to begin delivery.
          </p>
        </div>

        <button
          type="button"
          onClick={loadAssignments}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white border border-espresso/10 text-xs font-semibold text-espresso hover:bg-peach/40 transition self-start sm:self-auto"
        >
          <RefreshCw className="w-3.5 h-3.5" /> Refresh List
        </button>
      </div>

      {error && (
        <div className="rounded-2xl bg-red-50 border border-red-200 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <LoadingSpinner label="Checking available pickups..." />
      ) : assignments.length === 0 ? (
        <div className="bg-white rounded-3xl border border-espresso/10 p-12 text-center space-y-2">
          <Package className="w-10 h-10 text-terracotta mx-auto" />
          <h2 className="font-serif text-2xl text-espresso">No pending pickups right now</h2>
          <p className="text-sm text-cocoa">
            When a restaurant marks an order Ready for Pickup, it appears here automatically.
          </p>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-5">
          {assignments.map((item) => (
            <article
              key={item.order_id}
              className="bg-white rounded-3xl p-6 border border-espresso/10 shadow-card flex flex-col justify-between gap-5"
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-espresso">
                    {item.order_number}
                  </span>
                  <div className="flex items-center gap-2">
                    <StatusBadge status={item.order_status} />
                    <span className="inline-flex items-center gap-1 px-3 py-0.5 rounded-full bg-peach text-terracotta-dark text-xs font-bold">
                      <DollarSign className="w-3 h-3" />
                      {Number(item.delivery_fee).toFixed(2)} fee
                    </span>
                  </div>
                </div>

                {/* Pickup Info */}
                <div className="p-3.5 rounded-2xl bg-cream border border-espresso/10 space-y-1">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-terracotta flex items-center gap-1.5">
                    <Store className="w-3.5 h-3.5" /> Pickup Restaurant
                  </p>
                  <p className="font-serif text-lg font-semibold text-espresso">
                    {item.restaurant_name}
                  </p>
                  <p className="text-xs text-cocoa">{item.restaurant_address}</p>
                </div>

                {/* Dropoff Info */}
                <div className="p-3.5 rounded-2xl bg-cream border border-espresso/10 space-y-1">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-emerald-700 flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5" /> Customer Drop-off
                  </p>
                  <p className="text-sm font-semibold text-espresso">{item.customer_name}</p>
                  <p className="text-xs text-cocoa">{item.delivery_address}</p>
                </div>

                <p className="text-xs text-clay">
                  {item.item_count} item(s):{" "}
                  {item.items.map((i) => `${i.quantity}x ${i.food_name}`).join(", ")}
                </p>
              </div>

              <button
                type="button"
                disabled={acceptingId === item.order_id}
                onClick={() => handleAccept(item)}
                className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-full bg-terracotta hover:bg-terracotta-dark text-white text-sm font-semibold transition shadow-sm"
              >
                <CheckCircle2 className="w-4 h-4" />
                {acceptingId === item.order_id ? "Accepting..." : "Accept Assignment"}
              </button>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
