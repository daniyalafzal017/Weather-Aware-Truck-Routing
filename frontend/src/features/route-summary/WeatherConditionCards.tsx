import { CloudRain, CloudSnow, Wind } from "lucide-react";
import { convertPrecip, convertWind, type UnitPreferences } from "@/lib/units";
import type { RouteOption } from "@/types/trip";

interface WeatherConditionCardsProps {
  route: RouteOption | undefined;
  units: UnitPreferences;
}

function getWindStatus(mph: number) {
  if (mph >= 55) return { label: "No Travel", color: "text-fuchsia-600 dark:text-fuchsia-300", bar: "bg-fuchsia-500" };
  if (mph >= 45) return { label: "Severe", color: "text-red-600 dark:text-red-300", bar: "bg-red-500" };
  if (mph >= 35) return { label: "High", color: "text-orange-600 dark:text-orange-300", bar: "bg-orange-500" };
  if (mph >= 25) return { label: "Moderate", color: "text-amber-600 dark:text-amber-300", bar: "bg-amber-500" };
  return { label: "Low", color: "text-emerald-600 dark:text-emerald-300", bar: "bg-sky-500" };
}

function getRainStatus(inHr: number) {
  if (inHr > 1.0) return { label: "No Travel", color: "text-fuchsia-600 dark:text-fuchsia-300", bar: "bg-fuchsia-500" };
  if (inHr > 0.5) return { label: "Severe", color: "text-red-600 dark:text-red-300", bar: "bg-red-500" };
  if (inHr > 0.25) return { label: "High", color: "text-orange-600 dark:text-orange-300", bar: "bg-orange-500" };
  if (inHr >= 0.1) return { label: "Moderate", color: "text-amber-600 dark:text-amber-300", bar: "bg-amber-500" };
  return { label: "Low", color: "text-emerald-600 dark:text-emerald-300", bar: "bg-blue-500" };
}

function getSnowStatus(inHr: number) {
  if (inHr > 3.0) return { label: "No Travel", color: "text-fuchsia-600 dark:text-fuchsia-300", bar: "bg-fuchsia-500" };
  if (inHr > 2.0) return { label: "Severe", color: "text-red-600 dark:text-red-300", bar: "bg-red-500" };
  if (inHr > 1.0) return { label: "High", color: "text-orange-600 dark:text-orange-300", bar: "bg-orange-500" };
  if (inHr >= 0.5) return { label: "Moderate", color: "text-amber-600 dark:text-amber-300", bar: "bg-amber-500" };
  return { label: "Low", color: "text-emerald-600 dark:text-emerald-300", bar: "bg-indigo-500" };
}

export function WeatherConditionCards({ route, units }: WeatherConditionCardsProps) {
  if (!route || !route.checkpoints.length) return null;

  const peakWind = Math.max(...route.checkpoints.map((c) => c.weather.wind_mph));
  const peakRain = Math.max(...route.checkpoints.map((c) => c.weather.rain_in_hr));
  const peakSnow = Math.max(...route.checkpoints.map((c) => c.weather.snow_in_hr));

  const windSt = getWindStatus(peakWind);
  const rainSt = getRainStatus(peakRain);
  const snowSt = getSnowStatus(peakSnow);

  const windUnitLabel = units.wind === "kmh" ? "km/h" : "mph";
  const precipUnitLabel = units.precip === "mm" ? "mm/hr" : "in/hr";

  const cards = [
    {
      id: "wind",
      title: "Peak Wind",
      value: `${convertWind(peakWind, units.wind).toFixed(1)}`,
      unit: windUnitLabel,
      status: windSt,
      pct: Math.min(100, (peakWind / 60) * 100),
      Icon: Wind,
      shell:
        "border-sky-200/90 bg-gradient-to-br from-sky-50 via-white to-cyan-50/70 dark:border-sky-500/25 dark:from-sky-950/50 dark:via-slate-900/80 dark:to-cyan-950/30",
      iconWrap: "bg-sky-500/15 text-sky-600 dark:bg-sky-400/15 dark:text-sky-300",
    },
    {
      id: "rain",
      title: "Peak Rain",
      value: `${convertPrecip(peakRain, units.precip)}`,
      unit: precipUnitLabel,
      status: rainSt,
      pct: Math.min(100, (peakRain / 1.1) * 100),
      Icon: CloudRain,
      shell:
        "border-blue-200/90 bg-gradient-to-br from-blue-50 via-white to-indigo-50/70 dark:border-blue-500/25 dark:from-blue-950/50 dark:via-slate-900/80 dark:to-indigo-950/30",
      iconWrap: "bg-blue-500/15 text-blue-600 dark:bg-blue-400/15 dark:text-blue-300",
    },
    {
      id: "snow",
      title: "Peak Snow",
      value: `${convertPrecip(peakSnow, units.precip)}`,
      unit: precipUnitLabel,
      status: snowSt,
      pct: Math.min(100, (peakSnow / 3.2) * 100),
      Icon: CloudSnow,
      shell:
        "border-indigo-200/90 bg-gradient-to-br from-indigo-50 via-white to-purple-50/70 dark:border-indigo-500/25 dark:from-indigo-950/50 dark:via-slate-900/80 dark:to-purple-950/30",
      iconWrap: "bg-indigo-500/15 text-indigo-600 dark:bg-indigo-400/15 dark:text-indigo-300",
    },
  ];

  return (
    <div className="mb-3 grid grid-cols-3 gap-2">
      {cards.map((c) => {
        const Icon = c.Icon;
        return (
          <div
            key={c.id}
            className={`rounded-xl border p-2.5 shadow-xs transition-transform hover:-translate-y-0.5 ${c.shell}`}
          >
            <div className="flex items-center justify-between gap-1">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {c.title}
              </span>
              <span className={`flex h-6 w-6 items-center justify-center rounded-lg ${c.iconWrap}`}>
                <Icon className="h-3.5 w-3.5" />
              </span>
            </div>

            <div className="mt-1.5 flex items-baseline gap-1">
              <span className="font-mono text-base font-bold text-slate-900 dark:text-white">
                {c.value}
              </span>
              <span className="text-[10px] text-slate-500 dark:text-slate-400">{c.unit}</span>
            </div>

            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-200/80 dark:bg-slate-800">
              <div
                className={`h-full rounded-full transition-all duration-300 ${c.status.bar}`}
                style={{ width: `${Math.max(8, c.pct)}%` }}
              />
            </div>

            <div className={`mt-1 text-[10px] font-semibold ${c.status.color}`}>
              {c.status.label}
            </div>
          </div>
        );
      })}
    </div>
  );
}
