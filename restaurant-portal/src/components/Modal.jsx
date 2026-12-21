import { X } from "lucide-react";

export default function Modal({ open, onClose, title, subtitle, children, maxWidth = "max-w-2xl" }) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-espresso/45 backdrop-blur-sm">
      <div
        className={`bg-white rounded-3xl border border-espresso/10 shadow-2xl w-full ${maxWidth} max-h-[90vh] flex flex-col overflow-hidden animate-fade-up`}
      >
        <div className="px-6 py-4 border-b border-espresso/10 flex items-start justify-between gap-4">
          <div>
            <h3 className="font-serif text-xl font-semibold text-espresso">{title}</h3>
            {subtitle && <p className="text-xs text-clay mt-0.5">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-full hover:bg-cream text-clay transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-5">{children}</div>
      </div>
    </div>
  );
}
