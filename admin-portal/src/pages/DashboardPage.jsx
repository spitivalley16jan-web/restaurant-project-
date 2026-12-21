import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Users,
  Store,
  ShoppingBag,
  Bike,
  DollarSign,
  Clock,
  ArrowRight,
  History,
} from "lucide-react";
import api, { getErrorMessage } from "../api/client";
import StatCard from "../components/StatCard";
import SalesChart from "../components/SalesChart";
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
        const res = await api.get("/api/admin/dashboard");
        if (active) setData(res.data);
      } catch (err) {
        if (active) setError(getErrorMessage(err, "Unable to load dashboard statistics."));
      } finally {
        if (active) setLoading(false);
      }
    };
    loadDashboard();
    return () => {
      active = false;
    };
  }, []);

  if (loading) return <LoadingSpinner label="Loading marketplace metrics..." />;
  if (error) {
    return (
      <div className="rounded-3xl bg-red-50 border border-red-200 p-6 text-sm text-red-700">
        {error}
      </div>
    );
  }
  if (!data) return null;

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-terracotta">Overview</p>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-espresso mt-1">
            Marketplace Dashboard
          </h1>
          <p className="text-sm text-cocoa mt-1">
            Live metrics, restaurant approval queue, and recent marketplace orders.
          </p>
        </div>

        {data.pending_restaurant_approvals > 0 && (
          <Link
            to="/restaurants?approval=pending"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-peach text-terracotta-dark border border-terracotta/25 text-xs font-bold hover:bg-peach-deep/60 transition self-start sm:self-auto"
          >
            <Clock className="w-4 h-4" />
            {data.pending_restaurant_approvals} Pending Restaurant Approval
            {data.pending_restaurant_approvals > 1 ? "s" : ""}
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        )}
      </div>

      {/* 6 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
        <StatCard
          title="Total Sales"
          value={`$${Number(data.total_sales).toFixed(2)}`}
          subtitle="Gross non-cancelled marketplace revenue"
          icon={DollarSign}
          accent="terracotta"
        />
        <StatCard
          title="Total Orders"
          value={data.total_orders}
          subtitle="All customer orders recorded in PostgreSQL"
          icon={ShoppingBag}
          accent="peach"
        />
        <StatCard
          title="Total Customers"
          value={data.total_customers}
          subtitle="Registered customer accounts"
          icon={Users}
          accent="emerald"
        />
        <StatCard
          title="Total Restaurants"
          value={data.total_restaurants}
          subtitle={`${data.active_restaurants} approved & active kitchens`}
          icon={Store}
          accent="terracotta"
        />
        <StatCard
          title="Delivery Partners"
          value={data.total_delivery_partners}
          subtitle={`${data.pending_partner_approvals} awaiting approval`}
          icon={Bike}
          accent="peach"
        />
        <StatCard
          title="Pending Approvals"
          value={data.pending_restaurant_approvals}
          subtitle="Restaurant registrations waiting for review"
          icon={Clock}
          accent="amber"
        />
      </div>

      {/* Chart + Recent Audit Activity */}
      <div className="grid lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8">
          <SalesChart
            data={data.sales_overview}
            title="Sales Overview (Last 7 Days)"
            subtitle="Daily order volume & non-cancelled revenue"
          />
        </div>

        <div className="lg:col-span-4 bg-white rounded-3xl p-6 border border-espresso/10 shadow-card space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-xl font-semibold text-espresso flex items-center gap-2">
              <History className="w-4 h-4 text-terracotta" /> Admin Activity
            </h2>
            <Link to="/profile" className="text-xs font-semibold text-terracotta hover:underline">
              View all
            </Link>
          </div>

          <div className="space-y-3">
            {data.recent_audit_logs.map((log) => (
              <div
                key={log.id}
                className="p-3 rounded-2xl bg-cream border border-espresso/10 space-y-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-terracotta-dark uppercase tracking-wide">
                    {log.action.replace(/_/g, " ")}
                  </span>
                  <span className="text-[10px] text-clay">
                    {new Date(log.created_at).toLocaleDateString()}
                  </span>
                </div>
                <p className="text-xs text-cocoa leading-snug">{log.details}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recent Orders Table */}
      <div className="bg-white rounded-3xl border border-espresso/10 shadow-card overflow-hidden">
        <div className="px-6 py-4 border-b border-espresso/10 flex items-center justify-between">
          <div>
            <h2 className="font-serif text-xl font-semibold text-espresso">Recent Orders</h2>
            <p className="text-xs text-clay">Latest transactions across all partner kitchens</p>
          </div>
          <Link
            to="/orders"
            className="inline-flex items-center gap-1 text-xs font-semibold text-terracotta hover:underline"
          >
            Manage Orders <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-cream/60 text-[11px] font-bold uppercase tracking-wider text-clay border-b border-espresso/10">
                <th className="py-3.5 px-6">Order ID</th>
                <th className="py-3.5 px-4">Customer</th>
                <th className="py-3.5 px-4">Restaurant</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4">Total</th>
                <th className="py-3.5 px-6">Placed</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-espresso/10 text-sm">
              {data.recent_orders.map((order) => (
                <tr key={order.id} className="hover:bg-cream/40 transition">
                  <td className="py-3.5 px-6 font-semibold text-espresso">
                    {order.order_number}
                  </td>
                  <td className="py-3.5 px-4 text-cocoa">{order.customer_name}</td>
                  <td className="py-3.5 px-4 text-espresso font-medium">
                    {order.restaurant_name}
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
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
