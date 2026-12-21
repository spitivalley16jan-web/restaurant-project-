import { Loader2 } from "lucide-react";

export default function LoadingSpinner({ label = "Loading dashboard data..." }) {
  return (
    <div className="flex flex-col items-center justify-center py-20 gap-3 text-cocoa">
      <Loader2 className="w-8 h-8 text-terracotta animate-spin" />
      <p className="text-sm font-medium">{label}</p>
    </div>
  );
}
