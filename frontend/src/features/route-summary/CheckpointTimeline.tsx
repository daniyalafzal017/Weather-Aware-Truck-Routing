import { AlertTriangle, CloudRain, CloudSnow, Thermometer, Wind } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { RISK_COLORS } from "@/lib/risk";
import {
  convertDistance,
  convertPrecip,
  convertWind,
  formatTemp,
  type UnitPreferences,
} from "@/lib/units";
import { formatEta } from "@/lib/utils";
import type { RouteOption } from "@/types/trip";

interface CheckpointTimelineProps {
  route: RouteOption | undefined;
  units: UnitPreferences;
}

export function CheckpointTimeline({ route, units }: CheckpointTimelineProps) {
  if (!route) return null;
  const distLabel = units.distance === "km" ? "Km" : "Mi";
  const windLabel = units.wind === "kmh" ? "km/h" : "mph";
  const precipLabel = units.precip === "mm" ? "mm" : "in";

  return (
    <div className="space-y-2.5">
      {route.checkpoints.map((cp) => {
        const riskStyle = RISK_COLORS[cp.risk.score] ?? RISK_COLORS[0];
        return (
          <div
            key={cp.index}
            className="rounded-xl border border-slate-200 bg-white/80 p-3 text-xs shadow-xs transition-all hover:border-slate-300 dark:border-slate-800/80 dark:bg-slate-950/60 dark:hover:border-slate-700"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="shrink-0 rounded-md bg-slate-100 px-2 py-0.5 font-mono font-semibold text-slate-800 dark:bg-slate-800 dark:text-slate-200">
                  {distLabel} {convertDistance(cp.distance_miles, units.distance)}
                </span>
                <div className="min-w-0">
                  {cp.location_name && (
                    <div className="truncate font-semibold text-slate-900 dark:text-white">
                      {cp.location_name}
                    </div>
                  )}
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    {formatEta(cp.eta)}
                  </div>
                </div>
              </div>
              <Badge className={riskStyle.badge}>{cp.risk.label}</Badge>
            </div>

            <div className="mt-2.5 grid grid-cols-4 gap-1.5 font-mono text-[11px]">
              <div className="rounded-lg border border-sky-200/80 bg-sky-50/70 px-2 py-1.5 dark:border-sky-500/20 dark:bg-sky-950/35">
                <div className="flex items-center gap-1 text-[10px] font-sans text-sky-700 dark:text-sky-300">
                  <Wind className="h-3 w-3" /> Wind
                </div>
                <div className="mt-0.5 font-semibold text-slate-900 dark:text-slate-100">
                  {convertWind(cp.weather.wind_mph, units.wind)}{" "}
                  <span className="text-[9px] font-normal opacity-75">{windLabel}</span>
                </div>
              </div>

              <div className="rounded-lg border border-blue-200/80 bg-blue-50/70 px-2 py-1.5 dark:border-blue-500/20 dark:bg-blue-950/35">
                <div className="flex items-center gap-1 text-[10px] font-sans text-blue-700 dark:text-blue-300">
                  <CloudRain className="h-3 w-3" /> Rain
                </div>
                <div className="mt-0.5 font-semibold text-slate-900 dark:text-slate-100">
                  {convertPrecip(cp.weather.rain_in_hr, units.precip)}{" "}
                  <span className="text-[9px] font-normal opacity-75">{precipLabel}</span>
                </div>
              </div>

              <div className="rounded-lg border border-indigo-200/80 bg-indigo-50/70 px-2 py-1.5 dark:border-indigo-500/20 dark:bg-indigo-950/35">
                <div className="flex items-center gap-1 text-[10px] font-sans text-indigo-700 dark:text-indigo-300">
                  <CloudSnow className="h-3 w-3" /> Snow
                </div>
                <div className="mt-0.5 font-semibold text-slate-900 dark:text-slate-100">
                  {convertPrecip(cp.weather.snow_in_hr, units.precip)}{" "}
                  <span className="text-[9px] font-normal opacity-75">{precipLabel}</span>
                </div>
              </div>

              <div className="rounded-lg border border-amber-200/80 bg-amber-50/70 px-2 py-1.5 dark:border-amber-500/20 dark:bg-amber-950/35">
                <div className="flex items-center gap-1 text-[10px] font-sans text-amber-700 dark:text-amber-300">
                  <Thermometer className="h-3 w-3" /> Temp
                </div>
                <div className="mt-0.5 font-semibold text-slate-900 dark:text-slate-100">
                  {formatTemp(cp.weather.temperature_f, units.temp)}
                </div>
              </div>
            </div>

            {cp.risk.load_escalated && (
              <div className="mt-2 flex items-start gap-1.5 rounded-md border border-red-200 bg-red-50 px-2 py-1 text-[11px] text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">
                <AlertTriangle className="mt-0.5 h-3 w-3 shrink-0" />
                <span>{cp.risk.reasons[cp.risk.reasons.length - 1]}</span>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
