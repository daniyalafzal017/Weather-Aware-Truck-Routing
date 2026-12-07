import { CloudRain, CloudSnow, Droplets, Radio, Wind } from "lucide-react";
import { convertPrecip, formatTemp, formatWind, type UnitPreferences } from "@/lib/units";
import type { LiveWeatherPoint } from "@/types/trip";

interface LiveWeatherReportProps {
  points: LiveWeatherPoint[] | undefined;
  units: UnitPreferences;
}

export function LiveWeatherReport({ points, units }: LiveWeatherReportProps) {
  if (!points || !points.length) return null;
  const precipUnit = units.precip === "mm" ? "mm" : "in";

  return (
    <div className="mb-3 rounded-xl border border-neutral-200/90 bg-neutral-50/80 p-3 dark:border-neutral-800 dark:bg-[#141518]">
      <div className="mb-2 flex items-center justify-between">
        <div className="flex items-center gap-1.5 text-xs font-bold text-neutral-900 dark:text-white">
          <Radio className="h-3.5 w-3.5 text-emerald-500 animate-pulse" />
          Live Route Weather Report
        </div>
        <span className="rounded bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
          LIVE NOW
        </span>
      </div>

      <div className="space-y-2">
        {points.map((pt, i) => (
          <div
            key={`${pt.location}-${i}`}
            className="rounded-lg border border-neutral-200/80 bg-white p-2.5 text-xs dark:border-neutral-800/90 dark:bg-[#1a1b1f]"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="truncate font-semibold text-neutral-900 dark:text-neutral-100">
                {pt.location}
              </span>
              <span className="shrink-0 font-mono text-sm font-bold text-orange-600 dark:text-orange-400">
                {formatTemp(pt.temperature_f, units.temp)}
              </span>
            </div>

            <div className="mt-0.5 text-[11px] font-medium text-neutral-500 dark:text-neutral-400">
              {pt.condition}
            </div>

            <div className="mt-2 grid grid-cols-4 gap-1 font-mono text-[10px] text-neutral-600 dark:text-neutral-300">
              <div className="flex items-center gap-1">
                <Wind className="h-3 w-3 text-sky-500" />
                {formatWind(pt.wind_mph, units.wind)}
              </div>
              <div className="flex items-center gap-1">
                <Droplets className="h-3 w-3 text-cyan-500" />
                {pt.humidity_pct}%
              </div>
              <div className="flex items-center gap-1">
                <CloudRain className="h-3 w-3 text-blue-500" />
                {convertPrecip(pt.rain_in_hr, units.precip)} {precipUnit}
              </div>
              <div className="flex items-center gap-1">
                <CloudSnow className="h-3 w-3 text-indigo-400" />
                {convertPrecip(pt.snow_in_hr, units.precip)} {precipUnit}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
