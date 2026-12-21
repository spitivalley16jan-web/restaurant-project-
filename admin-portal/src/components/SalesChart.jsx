export default function SalesChart({ data = [], title = "Sales Overview", subtitle = "" }) {
  const maxRevenue = Math.max(...data.map((d) => Number(d.revenue || 0)), 1);

  return (
    <div className="bg-white rounded-3xl p-6 border border-espresso/10 shadow-card space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h2 className="font-serif text-xl font-semibold text-espresso">{title}</h2>
          {subtitle && <p className="text-xs text-clay mt-0.5">{subtitle}</p>}
        </div>
        <span className="inline-flex items-center gap-2 text-xs font-semibold text-cocoa">
          <span className="w-3 h-3 rounded-sm bg-terracotta inline-block" /> Daily Revenue ($)
        </span>
      </div>

      {data.length === 0 ? (
        <p className="text-sm text-clay py-12 text-center">No sales activity recorded yet.</p>
      ) : (
        <div className="pt-2">
          <div className="h-52 flex items-end gap-2 sm:gap-3 border-b border-espresso/10 pb-3">
            {data.map((point) => {
              const rev = Number(point.revenue || 0);
              const pct = Math.max((rev / maxRevenue) * 100, rev > 0 ? 8 : 3);
              return (
                <div
                  key={point.date}
                  className="flex-1 flex flex-col items-center justify-end h-full group relative"
                >
                  {/* Hover tooltip */}
                  <div className="opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity absolute -top-11 bg-espresso text-white text-[11px] font-semibold px-2.5 py-1 rounded-xl whitespace-nowrap shadow-md z-10">
                    ${rev.toFixed(2)} · {point.orders} ord
                  </div>

                  <div className="w-full max-w-[44px] flex-1 flex items-end">
                    <div
                      style={{ height: `${pct}%` }}
                      className={`w-full rounded-t-xl transition-all duration-300 ${
                        rev > 0
                          ? "bg-gradient-to-t from-terracotta to-terracotta-light group-hover:from-terracotta-dark group-hover:to-terracotta"
                          : "bg-cream-dark"
                      }`}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex items-center gap-2 sm:gap-3 pt-2">
            {data.map((point) => (
              <div key={point.date} className="flex-1 text-center">
                <p className="text-[10px] sm:text-[11px] font-medium text-clay truncate">
                  {point.label}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
