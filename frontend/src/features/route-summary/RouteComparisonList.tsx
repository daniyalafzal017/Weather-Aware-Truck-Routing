import { Award, CheckCircle2, Clock, Route as RouteIcon, ShieldAlert, XCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { RISK_COLORS, ROUTE_PALETTE } from "@/lib/risk";
import { formatDistance, type UnitPreferences } from "@/lib/units";
import { cn, formatDuration, formatEta } from "@/lib/utils";
import type { RouteOption } from "@/types/trip";

interface RouteComparisonListProps {
  routes: RouteOption[];
  selectedRouteId: string | null;
  onSelectRoute: (routeId: string) => void;
  units: UnitPreferences;
}

export function RouteComparisonList({
  routes,
  selectedRouteId,
  onSelectRoute,
  units,
}: RouteComparisonListProps) {
  if (!routes.length) return null;

  return (
    <div className="space-y-2.5">
      {routes.map((route) => {
        const isSelected = route.route_id === selectedRouteId;
        const palette = ROUTE_PALETTE[(route.rank - 1) % ROUTE_PALETTE.length];
        const s = route.risk_summary;
        const maxRiskColor = RISK_COLORS[s.max_risk_level] ?? RISK_COLORS[0];
        const total = Math.max(route.distance_miles, 1);

        const segments = [
          { label: "Low", miles: s.low_miles, color: RISK_COLORS[0].hex },
          { label: "Mod", miles: s.moderate_miles, color: RISK_COLORS[1].hex },
          { label: "High", miles: s.high_miles, color: RISK_COLORS[2].hex },
          { label: "Severe", miles: s.severe_miles, color: RISK_COLORS[3].hex },
          { label: "No Travel", miles: s.no_travel_miles, color: RISK_COLORS[4].hex },
        ].filter((seg) => seg.miles > 0);

        return (
          <button
            key={route.route_id}
            type="button"
            onClick={() => onSelectRoute(route.route_id)}
            className={cn(
              "w-full rounded-xl border p-3.5 text-left transition-all cursor-pointer",
              isSelected
                ? "border-orange-500/80 bg-orange-50/40 shadow-md shadow-orange-500/10 dark:border-orange-500/70 dark:bg-[#22242a]"
                : "border-neutral-200 bg-white/80 hover:border-neutral-300 hover:bg-neutral-50 dark:border-neutral-800/90 dark:bg-[#141518] dark:hover:border-neutral-700 dark:hover:bg-[#1e2025]"
            )}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span
                  className="h-3 w-3 shrink-0 rounded-full"
                  style={{ backgroundColor: palette.stroke }}
                />
                <span className="line-clamp-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
                  {route.name}
                </span>
              </div>
              {route.is_recommended ? (
                <Badge className="shrink-0 border-orange-300 bg-orange-50 text-orange-700 dark:border-orange-500/40 dark:bg-orange-500/15 dark:text-orange-300">
                  <Award className="h-3 w-3" />
                  Recommended
                </Badge>
              ) : (
                <Badge className="shrink-0 border-slate-200 bg-slate-100 text-slate-600 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-300">
                  Rank #{route.rank}
                </Badge>
              )}
            </div>

            <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400">
              {route.recommendation_reason}
            </p>

            <div className="mt-3 grid grid-cols-3 gap-2 text-xs">
              <div className="rounded-lg bg-slate-100/90 px-2.5 py-1.5 dark:bg-slate-950/70">
                <div className="flex items-center gap-1 text-[10px] uppercase tracking-wider text-slate-500">
                  <RouteIcon className="h-3 w-3" /> Distance
                </div>
                <div className="mt-0.5 font-mono font-semibold text-slate-800 dark:text-slate-200">
                  {formatDistance(route.distance_miles, units.distance)}
                </div>
              </div>
              <div className="rounded-lg bg-slate-100/90 px-2.5 py-1.5 dark:bg-slate-950/70">
                <div className="flex items-center gap-1 text-[10px] uppercase tracking-wider text-slate-500">
                  <Clock className="h-3 w-3" /> Drive Time
                </div>
                <div className="mt-0.5 font-mono font-semibold text-slate-800 dark:text-slate-200">
                  {formatDuration(route.duration_minutes)}
                </div>
              </div>
              <div className="rounded-lg bg-slate-100/90 px-2.5 py-1.5 dark:bg-slate-950/70">
                <div className="flex items-center gap-1 text-[10px] uppercase tracking-wider text-slate-500">
                  <ShieldAlert className="h-3 w-3" /> Peak Risk
                </div>
                <div className="mt-0.5 font-semibold" style={{ color: maxRiskColor.hex }}>
                  {s.max_risk_label}
                </div>
              </div>
            </div>

            {/* Stacked Risk Mileage Bar */}
            <div className="mt-3">
              <div className="flex h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-950">
                {segments.map((seg) => (
                  <div
                    key={seg.label}
                    title={`${seg.label}: ${seg.miles} mi`}
                    style={{
                      width: `${(seg.miles / total) * 100}%`,
                      backgroundColor: seg.color,
                    }}
                  />
                ))}
              </div>
              <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                <span
                  className={`inline-flex items-center gap-1 font-semibold ${
                    s.no_travel_miles === 0
                      ? "text-emerald-600 dark:text-emerald-400"
                      : "text-red-600 dark:text-red-400"
                  }`}
                >
                  {s.no_travel_miles === 0 ? (
                    <>
                      <CheckCircle2 className="h-3.5 w-3.5" /> Can Travel
                    </>
                  ) : (
                    <>
                      <XCircle className="h-3.5 w-3.5" /> No Travel
                    </>
                  )}
                </span>
                <span className="font-mono">
                  Avg Risk: <b className="text-slate-800 dark:text-slate-200">{s.average_risk.toFixed(2)}</b>
                </span>
              </div>
            </div>
          </button>
        );
      })}
    </div>
  );
}
