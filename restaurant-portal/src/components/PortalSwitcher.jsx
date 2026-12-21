const host = typeof window !== "undefined" ? window.location.hostname : "127.0.0.1";

const PORTALS = [
  { key: "customer", label: "Customer", port: 5173 },
  { key: "admin", label: "Admin", port: 5174 },
  { key: "restaurant", label: "Restaurant", port: 5175 },
  { key: "delivery", label: "Delivery", port: 5176 },
];

export default function PortalSwitcher({ current = "restaurant" }) {
  return (
    <div className="bg-espresso text-cream text-[11px] border-b border-white/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-1.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <a
            href={`http://${host}:8000/hub`}
            className="font-semibold text-peach-deep hover:text-white transition"
          >
            Savora 4-Portal Hub
          </a>
          <span className="text-white/30 hidden sm:inline">|</span>
          <span className="text-white/65 hidden sm:inline">Switch workspace:</span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {PORTALS.map((p) => {
            const active = p.key === current;
            return (
              <a
                key={p.key}
                href={`http://${host}:${p.port}/`}
                className={`px-2.5 py-0.5 rounded-full font-semibold transition ${
                  active
                    ? "bg-terracotta text-white"
                    : "bg-white/10 text-cream/85 hover:bg-white/20"
                }`}
              >
                {p.label}
              </a>
            );
          })}
          <a
            href={`http://${host}:8000/docs`}
            target="_blank"
            rel="noreferrer"
            className="px-2.5 py-0.5 rounded-full bg-white/10 text-peach-deep hover:bg-white/20 font-semibold transition"
          >
            API Docs
          </a>
        </div>
      </div>
    </div>
  );
}
