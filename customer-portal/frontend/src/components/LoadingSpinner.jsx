import { Loader2 } from "lucide-react";

export default function LoadingSpinner({ label = "Loading..." }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 gap-3 text-cocoa">
      <Loader2 className="w-8 h-8 text-terracotta animate-spin" />
      <p className="text-sm font-medium">{label}</p>
    </div>
  );
}

export function MasonrySkeleton({ count = 6 }) {
  const heights = ["h-72", "h-96", "h-64", "h-80", "h-72", "h-88"];
  return (
    <div className="columns-1 sm:columns-2 lg:columns-3 xl:columns-4 gap-6">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="break-inside-avoid mb-6 bg-cream-card rounded-3xl overflow-hidden border border-espresso/5 animate-pulse"
        >
          <div className={`w-full ${heights[idx % heights.length]} bg-peach/50`} />
          <div className="p-4 space-y-2.5">
            <div className="h-5 w-3/4 rounded-full bg-cream-dark" />
            <div className="h-3.5 w-full rounded-full bg-cream-dark/70" />
            <div className="h-3.5 w-1/2 rounded-full bg-cream-dark/70" />
          </div>
        </div>
      ))}
    </div>
  );
}
