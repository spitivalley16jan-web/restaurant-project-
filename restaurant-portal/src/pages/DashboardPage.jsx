import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  ShoppingBag,
  Clock,
  CheckCircle2,
  DollarSign,
  CalendarDays,
  ArrowRight,
  AlertCircle,
  Utensils,
} from "lucide-react";
import api, { getErrorMessage } from "../api/client";
import StatCard from "../components/StatCard";
import StatusBadge from "../components/StatusBadge";
import LoadingSpinner from "../components/LoadingSpinner";

export default function DashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    const loadDashboard = async () => {
      setLoading(true);
      setError("");
      try {
        const res = await api.get("/api/restaurant/dashboard");
        if (active) setData(res.data);
      } catch (err) {
        if (active) setError(getErrorMessage(err, "Could not load kitchen dashboard."));
      } finally {
        if (active) setLoading(false);
      }
    };
    loadDashboard();
    return () => {
      active = false;
    };
  }, []);

  if (loading) return <LoadingSpinner label="Opening your kitchen dashboard..." />;
  if (error) {
    return (
      <div className="rounded-3xl bg-red-50 border border-red-200 p-6 text-sm text-red-700">
        {error}
      </div>
    );
  }
  if (!data) return null;

  const { restaurant } = data;

  return (
    <div className="space-y-8">
      {/* Approval Status Banner */}
      {restaurant.approval_status === "pending" && (
        <div className="rounded-3xl bg-amber-50 border border-amber-200 p-5 flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
          <div className="text-sm text-amber-900">
            <p className="font-semibold">Awaiting Administrator Approval</p>
            <p className="text-xs mt-0.5">
              You can set up your restaurant profile and menu items right now. Once an
              administrator approves your application, your kitchen will appear on the Customer
              Portal.
            </p>
          </div>
        </div>
      )}

      {restaurant.approval_status === "rejected" && (
        <div className="rounded-3xl bg-red-50 border border-red-200 p-5 flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-red-700 shrink-0 mt-0.5" />
          <div className="text-sm text-red-900">
            <p className="font-semibold">Application Needs Attention</p>
            <p className="text-xs mt-0.5">
              Reason: {restaurant.rejection_reason || "Please contact marketplace support."}
            </p>
          </div>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-terracotta">
            Kitchen Overview
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-espresso mt-1">
            {restaurant.name}
          </h1>
          <p className="text-sm text-cocoa mt-1">
            {restaurant.cuisine_type} · {restaurant.opening_hours}
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <Link
            to="/orders"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-terracotta hover:bg-terracotta-dark text-white text-xs font-semibold transition shadow-sm"
          >
            Manage Orders ({data.pending_orders} pending)
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
          <Link
            to="/menu"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-white border border-espresso/15 text-espresso text-xs font-semibold hover:bg-peach/40 transition"
          >
            <Utensils className="w-3.5 h-3.5 text-terracotta" />
            Menu ({data.menu_item_count} dishes)
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4">
        <StatCard
          title="Total Orders"
          value={data.total_orders}
          subtitle="All orders received"
          icon={ShoppingBag}
          accent="peach"
        />
        <StatCard
          title="Today's Orders"
          value={data.todays_orders}
          subtitle="Placed today"
          icon={CalendarDays}
          accent="terracotta"
        />
        <StatCard
          title="Pending Orders"
          value={data.pending_orders}
          subtitle="Waiting for acceptance"
          icon={Clock}
          accent="amber"
        />
        <StatCard
          title="Completed Orders"
          value={data.completed_orders}
          subtitle="Delivered to customers"
          icon={CheckCircle2}
          accent="emerald"
        />
        <StatCard
          title="Total Sales"
          value={`$${Number(data.total_sales).toFixed(2)}`}
          subtitle="Non-cancelled revenue"
          icon={DollarSign}
          accent="terracotta"
        />
      </div>

      {/* Recent Orders */}
      <div className="bg-white rounded-3xl border border-espresso/10 shadow-card overflow-hidden">
        <div className="px-6 py-4 border-b border-espresso/10 flex items-center justify-between">
          <div>
            <h2 className="font-serif text-xl font-semibold text-espresso">Recent Orders</h2>
            <p className="text-xs text-clay">Latest customer orders for {restaurant.name}</p>
          </div>
          <Link
            to="/orders"
            className="inline-flex items-center gap-1 text-xs font-semibold text-terracotta hover:underline"
          >
            Open Order Board <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-cream/60 text-[11px] font-bold uppercase tracking-wider text-clay border-b border-espresso/10">
                <th className="py-3.5 px-6">Order ID</th>
                <th className="py-3.5 px-4">Customer</th>
                <th className="py-3.5 px-4">Dishes</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4">Total</th>
                <th className="py-3.5 px-6">Placed</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-espresso/10 text-sm">
              {data.recent_orders.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-clay">
                    No orders yet. Add enticing dishes to your menu!
                  </td>
                </tr>
              ) : (
                data.recent_orders.map((order) => (
                  <tr key={order.id} className="hover:bg-cream/40 transition">
                    <td className="py-3.5 px-6 font-bold text-espresso">{order.order_number}</td>
                    <td className="py-3.5 px-4 text-cocoa">{order.customer_name}</td>
                    <td className="py-3.5 px-4 text-xs text-espresso max-w-xs truncate">
                      {order.items.map((i) => `${i.quantity}x ${i.food_name}`).join(", ")}
                    </td>
                    <td className="py-3.5 px-4">
                      <StatusBadge status={order.status} />
                    </td>
                    <td className="py-3.5 px-4 font-bold text-terracotta-dark">
                      ${Number(order.total_amount).toFixed(2)}
                    </td>
                    <td className="py-3.5 px-6 text-xs text-clay">
                      {new Date(order.created_at).toLocaleString()}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
