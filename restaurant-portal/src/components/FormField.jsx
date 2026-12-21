export function FormField({ label, hint, error, children }) {
  return (
    <div className="space-y-1.5">
      {label && <label className="block text-xs font-semibold text-cocoa">{label}</label>}
      {children}
      {hint && !error && <p className="text-[11px] text-clay">{hint}</p>}
      {error && <p className="text-[11px] font-medium text-red-600">{error}</p>}
    </div>
  );
}

export const inputClass =
  "w-full px-3.5 py-2.5 text-sm rounded-2xl bg-cream border border-espresso/10 text-espresso placeholder:text-clay focus:outline-none focus:ring-2 focus:ring-terracotta/30 focus:border-terracotta transition";
