import { CloudRain, CloudSnow, ShieldAlert, Wind } from "lucide-react";
import { Slider } from "@/components/ui/slider";
import { cn, formatEta } from "@/lib/utils";
import type { HeatmapData, HeatmapMetric } from "@/types/trip";

interface ForecastSliderProps {
  heatmap: HeatmapData | null;
  forecastHour: number;
  onChangeHour: (hour: number) => void;
  metric: HeatmapMetric;
  onChangeMetric: (metric: HeatmapMetric) => void;
}

const METRICS: {
  id: HeatmapMetric;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  activeClass: string;
}[] = [
  {
    id: "risk",
    label: "Risk",
    icon: ShieldAlert,
    activeClass:
      "bg-white text-cyan-700 border border-cyan-300 shadow-sm dark:bg-cyan-500/20 dark:text-cyan-300 dark:border-cyan-500/40",
  },
  {
    id: "wind",
    label: "Wind",
    icon: Wind,
    activeClass:
      "bg-white text-sky-700 border border-sky-300 shadow-sm dark:bg-sky-500/20 dark:text-sky-300 dark:border-sky-500/40",
  },
  {
    id: "rain",
    label: "Rain",
    icon: CloudRain,
    activeClass:
      "bg-white text-blue-700 border border-blue-300 shadow-sm dark:bg-blue-500/20 dark:text-blue-300 dark:border-blue-500/40",
  },
  {
    id: "snow",
    label: "Snow",
    icon: CloudSnow,
    activeClass:
      "bg-white text-indigo-700 border border-indigo-300 shadow-sm dark:bg-indigo-500/20 dark:text-indigo-300 dark:border-indigo-500/40",
  },
];

export function ForecastSlider({
  heatmap,
  forecastHour,
  onChangeHour,
  metric,
  onChangeMetric,
}: ForecastSliderProps) {
  const maxHour = heatmap?.frames.length ? heatmap.frames.length - 1 : 48;
  const currentFrame = heatmap?.frames[forecastHour];

  return (
    <div className="rounded-xl border border-slate-200 bg-white/95 p-3 shadow-sm backdrop-blur-md dark:border-slate-800/90 dark:bg-slate-900/80 dark:shadow-xl">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
              Corridor 0–48h Forecast
            </span>
            <span className="rounded bg-orange-500/15 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-orange-600 dark:text-orange-400">
              +{forecastHour}h
            </span>
          </div>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            {currentFrame ? formatEta(currentFrame.timestamp) : "Analyze a trip to load 0–48h forecast"}
          </p>
        </div>

        <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-100 p-0.5 dark:border-slate-800 dark:bg-slate-950/70">
          {METRICS.map((m) => {
            const Icon = m.icon;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => onChangeMetric(m.id)}
                className={cn(
                  "flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-medium transition-all cursor-pointer",
                  metric === m.id
                    ? m.activeClass
                    : "border border-transparent text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200"
                )}
              >
                <Icon className="h-3 w-3" />
                {m.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex items-center gap-3">
        <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">0h</span>
        <Slider
          min={0}
          max={maxHour}
          step={1}
          value={[forecastHour]}
          disabled={!heatmap}
          onValueChange={(vals) => onChangeHour(vals[0] ?? 0)}
        />
        <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">48h</span>
      </div>
    </div>
  );
}
