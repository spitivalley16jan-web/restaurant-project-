import { useEffect, useState } from "react";
import { DollarSign, CheckCircle2, ShoppingBag, Award } from "lucide-react";
import api, { getErrorMessage } from "../api/client";
import StatCard from "../components/StatCard";
import SalesChart from "../components/SalesChart";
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
        const res = await api.get("/api/restaurant/reports");
        if (active) setReports(res.data);
      } catch (err) {
        if (active) setError(getErrorMessage(err, "Failed to load sales reports."));
      } finally {
        if (active) setLoading(false);
      }
    };
    loadReports();
    return () => {
      active = false;
    };
  }, []);

  if (loading) return <LoadingSpinner label="Preparing kitchen sales reports..." />;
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
        <p className="text-xs font-bold uppercase tracking-widest text-terracotta">
          Kitchen Performance
        </p>
        <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-espresso mt-1">
          Sales Reports
        </h1>
        <p className="text-sm text-cocoa mt-1">
          Track daily and monthly earnings, completed deliveries, and your best-selling dishes.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <StatCard
          title="Total Revenue"
          value={`$${Number(reports.total_revenue).toFixed(2)}`}
          subtitle="Gross non-cancelled kitchen sales"
          icon={DollarSign}
          accent="terracotta"
        />
        <StatCard
          title="Completed Orders"
          value={reports.total_completed_orders}
          subtitle="Successfully delivered"
          icon={CheckCircle2}
          accent="emerald"
        />
        <StatCard
          title="Total Orders"
          value={reports.total_orders}
          subtitle="All orders received"
          icon={ShoppingBag}
          accent="peach"
        />
      </div>

      <SalesChart
        data={reports.daily_sales}
        title="Daily Sales (Last 14 Days)"
        subtitle="Hover any bar to inspect daily order count & revenue"
      />

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Monthly Sales */}
        <div className="lg:col-span-5 bg-white rounded-3xl border border-espresso/10 shadow-card overflow-hidden">
          <div className="px-6 py-4 border-b border-espresso/10">
            <h2 className="font-serif text-xl font-semibold text-espresso">Monthly Sales</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-cream/60 text-[11px] font-bold uppercase tracking-wider text-clay border-b border-espresso/10">
                  <th className="py-3 px-6">Month</th>
                  <th className="py-3 px-4">Orders</th>
                  <th className="py-3 px-6 text-right">Sales</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-espresso/10 text-sm">
                {reports.monthly_sales.length === 0 ? (
                  <tr>
                    <td colSpan={3} className="py-8 text-center text-clay">
                      No monthly sales yet.
                    </td>
                  </tr>
                ) : (
                  reports.monthly_sales.map((m) => (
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

        {/* Best-Selling Dishes */}
        <div className="lg:col-span-7 bg-white rounded-3xl border border-espresso/10 shadow-card p-6 space-y-4">
          <h2 className="font-serif text-xl font-semibold text-espresso flex items-center gap-2">
            <Award className="w-5 h-5 text-terracotta" /> Best-Selling Dishes
          </h2>

          {reports.best_selling_dishes.length === 0 ? (
            <p className="text-sm text-clay py-6 text-center">No dish sales recorded yet.</p>
          ) : (
            <div className="divide-y divide-espresso/10">
              {reports.best_selling_dishes.map((dish, idx) => (
                <div key={dish.food_name} className="py-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-6 h-6 rounded-full bg-peach text-terracotta-dark text-xs font-bold flex items-center justify-center shrink-0">
                      {idx + 1}
                    </span>
                    {dish.food_image_url && (
                      <img
                        src={dish.food_image_url}
                        alt={dish.food_name}
                        className="w-11 h-11 rounded-xl object-cover shrink-0"
                      />
                    )}
                    <div className="min-w-0">
                      <p className="font-semibold text-sm text-espresso truncate">
                        {dish.food_name}
                      </p>
                      <p className="text-xs text-clay">{dish.quantity_sold} sold</p>
                    </div>
                  </div>
                  <span className="font-bold text-sm text-terracotta-dark shrink-0">
                    ${Number(dish.revenue).toFixed(2)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
