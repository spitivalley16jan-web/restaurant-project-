import { useEffect, useState } from "react";
import { CheckCircle2, Calendar, DollarSign } from "lucide-react";
import api, { getErrorMessage } from "../api/client";
import StatusBadge from "../components/StatusBadge";
import LoadingSpinner from "../components/LoadingSpinner";

export default function HistoryPage() {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .get("/api/delivery/history")
      .then((res) => setHistory(res.data))
      .catch((err) => setError(getErrorMessage(err, "Could not load delivery history.")))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner label="Loading completed deliveries..." />;

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-terracotta">Archive</p>
        <h1 className="font-serif text-3xl font-semibold text-espresso mt-1">Delivery History</h1>
        <p className="text-sm text-cocoa mt-1">
          Review your completed deliveries, order details, dates, and earnings per trip.
        </p>
      </div>

      {error && (
        <div className="rounded-2xl bg-red-50 border border-red-200 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {history.length === 0 ? (
        <div className="bg-white rounded-3xl border border-espresso/10 p-12 text-center space-y-2">
          <CheckCircle2 className="w-10 h-10 text-terracotta mx-auto" />
          <h2 className="font-serif text-2xl text-espresso">No completed deliveries yet</h2>
          <p className="text-sm text-cocoa">
            Completed trips will appear here with your delivery fee earnings.
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-3xl border border-espresso/10 shadow-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-cream/60 text-[11px] font-bold uppercase tracking-wider text-clay border-b border-espresso/10">
                  <th className="py-3.5 px-6">Order ID</th>
                  <th className="py-3.5 px-4">Restaurant → Customer</th>
                  <th className="py-3.5 px-4">Items</th>
                  <th className="py-3.5 px-4">Delivered On</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-6 text-right">Earnings</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-espresso/10 text-sm">
                {history.map((item) => (
                  <tr key={item.order_id} className="hover:bg-cream/40 transition">
                    <td className="py-3.5 px-6 font-bold text-espresso">{item.order_number}</td>
                    <td className="py-3.5 px-4">
                      <p className="font-semibold text-espresso">
                        {item.restaurant_name} → {item.customer_name}
                      </p>
                      <p className="text-xs text-clay truncate max-w-xs">
                        {item.delivery_address}
                      </p>
                    </td>
                    <td className="py-3.5 px-4 text-xs text-cocoa">
                      {item.items.map((i) => `${i.quantity}x ${i.food_name}`).join(", ")}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-clay">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5 text-terracotta" />
                        {item.delivered_at
                          ? new Date(item.delivered_at).toLocaleString()
                          : new Date(item.created_at).toLocaleString()}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusBadge status={item.assignment_status} />
                    </td>
                    <td className="py-3.5 px-6 text-right">
                      <span className="inline-flex items-center gap-0.5 font-bold text-emerald-700">
                        <DollarSign className="w-3.5 h-3.5" />
                        {Number(item.delivery_fee).toFixed(2)}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
