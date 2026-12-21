import { useEffect, useState } from "react";
import { Wallet, CalendarDays, CheckCircle2 } from "lucide-react";
import api, { getErrorMessage } from "../api/client";
import StatCard from "../components/StatCard";
import LoadingSpinner from "../components/LoadingSpinner";

export default function EarningsPage() {
  const [earnings, setEarnings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    api
      .get("/api/delivery/earnings")
      .then((res) => setEarnings(res.data))
      .catch((err) => setError(getErrorMessage(err, "Unable to load earnings report.")))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner label="Calculating your earnings..." />;
  if (error) {
    return (
      <div className="rounded-3xl bg-red-50 border border-red-200 p-6 text-sm text-red-700">
        {error}
      </div>
    );
  }
  if (!earnings) return null;

  const maxDaily = Math.max(...earnings.daily_earnings.map((d) => Number(d.earnings || 0)), 1);

  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-terracotta">Payouts</p>
        <h1 className="font-serif text-3xl font-semibold text-espresso mt-1">Delivery Earnings</h1>
        <p className="text-sm text-cocoa mt-1">
          Calculated directly from your completed deliveries in PostgreSQL.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <StatCard
          title="Total Earnings"
          value={`$${Number(earnings.total_earnings).toFixed(2)}`}
          subtitle="All completed deliveries"
          icon={Wallet}
          accent="terracotta"
        />
        <StatCard
          title="Weekly Earnings"
          value={`$${Number(earnings.weekly_earnings).toFixed(2)}`}
          subtitle="Last 7 days"
          icon={CalendarDays}
          accent="peach"
        />
        <StatCard
          title="Completed Trips"
          value={earnings.completed_delivery_count}
          subtitle="Verified delivered orders"
          icon={CheckCircle2}
          accent="emerald"
        />
      </div>

      {/* Daily Earnings Chart */}
      <div className="bg-white rounded-3xl p-6 border border-espresso/10 shadow-card space-y-5">
        <div>
          <h2 className="font-serif text-xl font-semibold text-espresso">
            Daily Earnings (Last 14 Days)
          </h2>
          <p className="text-xs text-clay mt-0.5">
            Hover any bar to inspect daily trips and earnings
          </p>
        </div>

        <div className="h-52 flex items-end gap-1.5 sm:gap-3 border-b border-espresso/10 pb-3 pt-2">
          {earnings.daily_earnings.map((d) => {
            const val = Number(d.earnings || 0);
            const pct = Math.max((val / maxDaily) * 100, val > 0 ? 10 : 3);
            return (
              <div
                key={d.date}
                className="flex-1 flex flex-col items-center justify-end h-full group relative"
              >
                <div className="opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity absolute -top-11 bg-espresso text-white text-[11px] font-semibold px-2.5 py-1 rounded-xl whitespace-nowrap shadow-md z-10">
                  ${val.toFixed(2)} · {d.deliveries} trip{d.deliveries === 1 ? "" : "s"}
                </div>

                <div className="w-full max-w-[40px] flex-1 flex items-end">
                  <div
                    style={{ height: `${pct}%` }}
                    className={`w-full rounded-t-xl transition-all ${
                      val > 0
                        ? "bg-gradient-to-t from-terracotta to-terracotta-light group-hover:from-terracotta-dark"
                        : "bg-cream-dark"
                    }`}
                  />
                </div>
              </div>
            );
          })}
        </div>

        <div className="flex items-center gap-1.5 sm:gap-3">
          {earnings.daily_earnings.map((d) => (
            <div key={d.date} className="flex-1 text-center">
              <p className="text-[10px] text-clay truncate">{d.label}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
