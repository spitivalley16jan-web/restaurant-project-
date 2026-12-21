import { useEffect, useState } from "react";
import { DollarSign, ShoppingBag, TrendingUp, XCircle, Star } from "lucide-react";
import api, { getErrorMessage } from "../api/client";
import StatCard from "../components/StatCard";
import SalesChart from "../components/SalesChart";
import StatusBadge from "../components/StatusBadge";
import LoadingSpinner from "../components/LoadingSpinner";

export default function ReportsPage() {
  const [reports, setReports] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    const loadReports = async () => {
      setLoading(true);
      setError("");
      try {
        const res = await api.get("/api/admin/reports");
        if (active) setReports(res.data);
      } catch (err) {
        if (active) setError(getErrorMessage(err, "Failed to load revenue reports."));
      } finally {
        if (active) setLoading(false);
      }
    };
    loadReports();
    return () => {
      active = false;
    };
  }, []);

  if (loading) return <LoadingSpinner label="Crunching marketplace analytics..." />;
  if (error) {
    return (
      <div className="rounded-3xl bg-red-50 border border-red-200 p-6 text-sm text-red-700">
        {error}
      </div>
    );
  }
  if (!reports) return null;

  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-terracotta">Analytics</p>
        <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-espresso mt-1">
          Revenue &amp; Performance Reports
        </h1>
        <p className="text-sm text-cocoa mt-1">
          Daily &amp; monthly order volume, restaurant revenue rankings, and order status summary.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <StatCard
          title="Total Revenue"
          value={`$${Number(reports.total_revenue).toFixed(2)}`}
          subtitle="Net of cancelled orders"
          icon={DollarSign}
          accent="terracotta"
        />
        <StatCard
          title="Total Orders"
          value={reports.total_orders}
          subtitle="All-time marketplace orders"
          icon={ShoppingBag}
          accent="peach"
        />
        <StatCard
          title="Avg Order Value"
          value={`$${Number(reports.average_order_value).toFixed(2)}`}
          subtitle="Per active completed/in-progress order"
          icon={TrendingUp}
          accent="emerald"
        />
        <StatCard
          title="Cancelled Orders"
          value={reports.cancelled_orders_count}
          subtitle="Excluded from total revenue"
          icon={XCircle}
          accent="amber"
        />
      </div>

      <SalesChart
        data={reports.daily_orders}
        title="Daily Orders & Revenue (Last 14 Days)"
        subtitle="Hover any bar to inspect daily order count and revenue"
      />

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Monthly Orders Breakdown */}
        <div className="lg:col-span-6 bg-white rounded-3xl border border-espresso/10 shadow-card overflow-hidden">
          <div className="px-6 py-4 border-b border-espresso/10">
            <h2 className="font-serif text-xl font-semibold text-espresso">Monthly Orders</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-cream/60 text-[11px] font-bold uppercase tracking-wider text-clay border-b border-espresso/10">
                  <th className="py-3 px-6">Month</th>
                  <th className="py-3 px-4">Orders</th>
                  <th className="py-3 px-6 text-right">Revenue</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-espresso/10 text-sm">
                {reports.monthly_orders.length === 0 ? (
                  <tr>
                    <td colSpan={3} className="py-8 text-center text-clay">
                      No monthly order data yet.
                    </td>
                  </tr>
                ) : (
                  reports.monthly_orders.map((m) => (
                    <tr key={m.month}>
                      <td className="py-3 px-6 font-semibold text-espresso">{m.label}</td>
                      <td className="py-3 px-4 text-cocoa">{m.orders}</td>
                      <td className="py-3 px-6 text-right font-bold text-terracotta-dark">
                        ${Number(m.revenue).toFixed(2)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Order Status Summary */}
        <div className="lg:col-span-6 bg-white rounded-3xl border border-espresso/10 shadow-card p-6 space-y-4">
          <h2 className="font-serif text-xl font-semibold text-espresso">Order Status Summary</h2>
          <div className="space-y-3">
            {reports.order_status_summary.map((item) => {
              const pct = reports.total_orders
                ? Math.round((item.count / reports.total_orders) * 100)
                : 0;
              return (
                <div key={item.status} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <StatusBadge status={item.status} />
                      <span className="text-cocoa font-medium">{item.count} orders</span>
                    </div>
                    <span className="font-bold text-espresso">
                      ${Number(item.revenue).toFixed(2)} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-cream-dark overflow-hidden">
                    <div
                      style={{ width: `${pct}%` }}
                      className="h-full rounded-full bg-terracotta"
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Restaurant Performance */}
      <div className="bg-white rounded-3xl border border-espresso/10 shadow-card overflow-hidden">
        <div className="px-6 py-4 border-b border-espresso/10">
          <h2 className="font-serif text-xl font-semibold text-espresso">
            Restaurant Performance
          </h2>
          <p className="text-xs text-clay">Ranked by verified non-cancelled revenue</p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-cream/60 text-[11px] font-bold uppercase tracking-wider text-clay border-b border-espresso/10">
                <th className="py-3.5 px-6">Restaurant</th>
                <th className="py-3.5 px-4">Cuisine</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4">Rating</th>
                <th className="py-3.5 px-4">Orders</th>
                <th className="py-3.5 px-6 text-right">Revenue</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-espresso/10 text-sm">
              {reports.restaurant_performance.map((rp) => (
                <tr key={rp.restaurant_id} className="hover:bg-cream/40 transition">
                  <td className="py-3.5 px-6 font-semibold text-espresso">
                    {rp.restaurant_name}
                  </td>
                  <td className="py-3.5 px-4 text-cocoa">{rp.cuisine_type}</td>
                  <td className="py-3.5 px-4">
                    <StatusBadge status={rp.approval_status} />
                  </td>
                  <td className="py-3.5 px-4">
                    <span className="inline-flex items-center gap-1 font-semibold text-espresso">
                      <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                      {Number(rp.rating).toFixed(1)}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 font-semibold text-espresso">{rp.order_count}</td>
                  <td className="py-3.5 px-6 text-right font-bold text-terracotta-dark">
                    ${Number(rp.revenue).toFixed(2)}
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
