const BADGE_CLASSES = {
  approved: "bg-emerald-50 text-emerald-800 border-emerald-200",
  active: "bg-emerald-50 text-emerald-800 border-emerald-200",
  verified: "bg-emerald-50 text-emerald-800 border-emerald-200",
  delivered: "bg-emerald-50 text-emerald-800 border-emerald-200",
  paid: "bg-emerald-50 text-emerald-800 border-emerald-200",
  pending: "bg-amber-50 text-amber-800 border-amber-200",
  confirmed: "bg-peach text-terracotta-dark border-terracotta/25",
  preparing: "bg-orange-50 text-orange-800 border-orange-200",
  ready_for_pickup: "bg-indigo-50 text-indigo-800 border-indigo-200",
  out_for_delivery: "bg-sky-50 text-sky-800 border-sky-200",
  in_transit: "bg-sky-50 text-sky-800 border-sky-200",
  rejected: "bg-red-50 text-red-700 border-red-200",
  cancelled: "bg-stone-100 text-stone-700 border-stone-200",
  inactive: "bg-stone-100 text-stone-700 border-stone-200",
  refunded: "bg-purple-50 text-purple-800 border-purple-200",
};

export default function StatusBadge({ status }) {
  const key = String(status || "").toLowerCase();
  const cls = BADGE_CLASSES[key] || "bg-cream text-espresso border-espresso/15";
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border capitalize ${cls}`}
    >
      {String(status || "").replace(/_/g, " ")}
    </span>
  );
}
