import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Bike,
  CheckCircle2,
  Clock,
  Wallet,
  CalendarDays,
  Power,
  ArrowRight,
  AlertCircle,
} from "lucide-react";
import api, { getErrorMessage } from "../api/client";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import StatCard from "../components/StatCard";
import StatusBadge from "../components/StatusBadge";
import LoadingSpinner from "../components/LoadingSpinner";

export default function DashboardPage() {
  const { updatePartnerState } = useAuth();
  const { showToast } = useToast();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [toggling, setToggling] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    const loadDashboard = async () => {
      setLoading(true);
      setError("");
      try {
        const res = await api.get("/api/delivery/dashboard");
        if (active) {
          setData(res.data);
          updatePartnerState(res.data.partner);
        }
      } catch (err) {
        if (active) setError(getErrorMessage(err, "Unable to load delivery dashboard."));
      } finally {
        if (active) setLoading(false);
      }
    };
    loadDashboard();
    return () => {
      active = false;
    };
  }, [updatePartnerState]);

  const handleToggleAvailability = async () => {
    if (!data) return;
    setToggling(true);
    try {
      const res = await api.patch("/api/delivery/availability", {
        is_available: !data.partner.is_available,
      });
      setData((prev) => ({ ...prev, partner: res.data }));
      updatePartnerState(res.data);
      showToast(
        res.data.is_available ? "You are now Online for deliveries." : "You are now Offline.",
        "success"
      );
    } catch (err) {
      showToast(getErrorMessage(err, "Could not update availability."), "error");
    } finally {
      setToggling(false);
    }
  };

  if (loading) return <LoadingSpinner label="Loading your rider dashboard..." />;
  if (error) {
    return (
      <div className="rounded-3xl bg-red-50 border border-red-200 p-6 text-sm text-red-700">
        {error}
      </div>
    );
  }
  if (!data) return null;

  const { partner } = data;
  const isApproved = partner.approval_status === "approved" && partner.is_active;

  return (
    <div className="space-y-8">
      {partner.approval_status === "pending" && (
        <div className="rounded-3xl bg-amber-50 border border-amber-200 p-5 flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
          <div className="text-sm text-amber-900">
            <p className="font-semibold">Account Pending Administrator Approval</p>
            <p className="text-xs mt-0.5">
              Your registration is under review. Once approved by an admin in the Admin Portal,
              you can go online and accept deliveries.
            </p>
          </div>
        </div>
      )}

      {partner.approval_status === "rejected" && (
        <div className="rounded-3xl bg-red-50 border border-red-200 p-5 flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-red-700 shrink-0 mt-0.5" />
          <div className="text-sm text-red-900">
            <p className="font-semibold">Registration Rejected</p>
            <p className="text-xs mt-0.5">
              Reason: {partner.rejection_reason || "Please contact support."}
            </p>
          </div>
        </div>
      )}

      {/* Header + Online/Offline Switch */}
      <div className="bg-white rounded-3xl p-6 border border-espresso/10 shadow-card flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-terracotta">
            Rider Control
          </p>
          <h1 className="font-serif text-3xl font-semibold text-espresso mt-1">
            Hello, {partner.full_name}
          </h1>
          <p className="text-sm text-cocoa mt-0.5">
            {partner.vehicle_type} ({partner.vehicle_number}) · {partner.city}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={!isApproved || toggling}
            onClick={handleToggleAvailability}
            className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-semibold transition shadow-sm disabled:opacity-50 ${
              partner.is_available
                ? "bg-emerald-600 hover:bg-emerald-700 text-white"
                : "bg-stone-200 hover:bg-stone-300 text-espresso"
            }`}
          >
            <Power className="w-4 h-4" />
            {partner.is_available ? "Online · Accepting Orders" : "Offline · Tap to Go Online"}
          </button>

          {isApproved && (
            <Link
              to="/assignments"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-terracotta hover:bg-terracotta-dark text-white text-xs font-semibold transition"
            >
              View Assignments <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          )}
        </div>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <StatCard
          title="Today's Deliveries"
          value={data.todays_deliveries}
          subtitle="Completed today"
          icon={CalendarDays}
          accent="terracotta"
        />
        <StatCard
          title="Pending Deliveries"
          value={data.pending_deliveries}
          subtitle={`${data.active_deliveries_count} currently active with you`}
          icon={Clock}
          accent="amber"
        />
        <StatCard
          title="Completed Deliveries"
          value={data.completed_deliveries}
          subtitle="Successfully delivered"
          icon={CheckCircle2}
          accent="emerald"
        />
        <StatCard
          title="Total Earnings"
          value={`$${Number(data.total_earnings).toFixed(2)}`}
          subtitle="Calculated from completed deliveries"
          icon={Wallet}
          accent="peach"
        />
      </div>

      {/* Recent Deliveries */}
      <div className="bg-white rounded-3xl border border-espresso/10 shadow-card overflow-hidden">
        <div className="px-6 py-4 border-b border-espresso/10 flex items-center justify-between">
          <div>
            <h2 className="font-serif text-xl font-semibold text-espresso">Recent Activity</h2>
            <p className="text-xs text-clay">Your latest accepted &amp; completed deliveries</p>
          </div>
          <Link
            to="/active"
            className="inline-flex items-center gap-1 text-xs font-semibold text-terracotta hover:underline"
          >
            Active Delivery <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {data.recent_deliveries.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <Bike className="w-8 h-8 text-terracotta mx-auto" />
            <p className="text-sm text-cocoa">
              No delivery trips yet. Check Delivery Assignments to claim an order!
            </p>
          </div>
        ) : (
          <div className="divide-y divide-espresso/10">
            {data.recent_deliveries.map((d) => (
              <div
                key={d.order_id}
                className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-espresso">{d.order_number}</span>
                    <StatusBadge status={d.assignment_status} />
                  </div>
                  <p className="text-sm font-semibold text-espresso">
                    {d.restaurant_name} → {d.customer_name}
                  </p>
                  <p className="text-xs text-clay">{d.delivery_address}</p>
                </div>

                <div className="sm:text-right shrink-0">
                  <p className="text-xs text-clay">Delivery Fee</p>
                  <p className="text-base font-bold text-terracotta-dark">
                    ${Number(d.delivery_fee).toFixed(2)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
