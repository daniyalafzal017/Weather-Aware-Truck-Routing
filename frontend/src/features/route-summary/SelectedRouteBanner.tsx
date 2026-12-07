import { CheckCircle2, XCircle } from "lucide-react";
import { formatDistance, type UnitPreferences } from "@/lib/units";
import { formatDuration, formatEta } from "@/lib/utils";
import type { RouteOption } from "@/types/trip";

interface SelectedRouteBannerProps {
  route: RouteOption | undefined;
  loadWeightLbs: number;
  units: UnitPreferences;
}

export function SelectedRouteBanner({ route, loadWeightLbs, units }: SelectedRouteBannerProps) {
  if (!route) return null;
  const canTravel = route.risk_summary.no_travel_miles === 0;

  return (
    <div className="mb-3 rounded-xl border border-neutral-200/90 bg-neutral-50 p-3 dark:border-neutral-800 dark:bg-[#141518]">
      <div className="flex items-center justify-between gap-2">
        <span className="rounded bg-orange-500/15 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-orange-600 dark:text-orange-400">
          Selected Corridor
        </span>
        <span className="font-mono text-[11px] text-neutral-500 dark:text-neutral-400">
          ETA {formatEta(route.estimated_arrival)}
        </span>
      </div>

      <div className="mt-1 text-sm font-bold text-neutral-900 dark:text-white">{route.name}</div>

      <div className="mt-1 flex items-center gap-3 font-mono text-xs text-neutral-600 dark:text-neutral-300">
        <span>{formatDistance(route.distance_miles, units.distance)}</span>
        <span>•</span>
        <span>{formatDuration(route.duration_minutes)}</span>
        <span>•</span>
        <span>Avg Risk {route.risk_summary.average_risk.toFixed(2)}</span>
      </div>

      <div
        className={`mt-2.5 flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs font-semibold ${
          canTravel
            ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300"
            : "border-red-200 bg-red-50 text-red-700 dark:border-red-500/30 dark:bg-red-500/15 dark:text-red-300"
        }`}
      >
        {canTravel ? (
          <>
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
            <span>Cleared to travel with {loadWeightLbs.toLocaleString()} lb load</span>
          </>
        ) : (
          <>
            <XCircle className="h-4 w-4 shrink-0 text-red-600 dark:text-red-400" />
            <span>
              Do NOT travel with {loadWeightLbs.toLocaleString()} lb load (
              {formatDistance(route.risk_summary.no_travel_miles, units.distance)} No-Travel)
            </span>
          </>
        )}
      </div>
    </div>
  );
}
