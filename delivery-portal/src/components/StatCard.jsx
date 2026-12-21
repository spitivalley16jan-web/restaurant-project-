export default function StatCard({ title, value, subtitle, icon: Icon, accent = "terracotta" }) {
  const accentBg =
    accent === "peach"
      ? "bg-peach text-terracotta-dark"
      : accent === "emerald"
      ? "bg-emerald-50 text-emerald-700"
      : accent === "amber"
      ? "bg-amber-50 text-amber-700"
      : "bg-terracotta/10 text-terracotta";

  return (
    <div className="bg-white rounded-3xl p-5 border border-espresso/10 shadow-card hover:shadow-card-hover transition-shadow">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-clay">{title}</p>
          <p className="font-serif text-3xl font-semibold text-espresso mt-1.5">{value}</p>
        </div>
        {Icon && (
          <span className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${accentBg}`}>
            <Icon className="w-5 h-5" />
          </span>
        )}
      </div>
      {subtitle && <p className="mt-3 text-xs text-cocoa">{subtitle}</p>}
    </div>
  );
}
