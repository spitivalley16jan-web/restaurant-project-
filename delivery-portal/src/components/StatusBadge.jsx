const BADGE_CLASSES = {
  approved: "bg-emerald-50 text-emerald-800 border-emerald-200",
  online: "bg-emerald-50 text-emerald-800 border-emerald-200",
  delivered: "bg-emerald-50 text-emerald-800 border-emerald-200",
  available: "bg-peach text-terracotta-dark border-terracotta/25",
  assigned: "bg-amber-50 text-amber-800 border-amber-200",
  picked_up: "bg-indigo-50 text-indigo-800 border-indigo-200",
  in_transit: "bg-sky-50 text-sky-800 border-sky-200",
  out_for_delivery: "bg-sky-50 text-sky-800 border-sky-200",
  ready_for_pickup: "bg-peach text-terracotta-dark border-terracotta/25",
  pending: "bg-amber-50 text-amber-800 border-amber-200",
  offline: "bg-stone-100 text-stone-700 border-stone-200",
  rejected: "bg-red-50 text-red-700 border-red-200",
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
