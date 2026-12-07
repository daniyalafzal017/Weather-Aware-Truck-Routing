import { CloudSnow, Flame, Globe, Layers, Map as MapIcon } from "lucide-react";
import { RISK_COLORS } from "@/lib/risk";
import type { MapStyle } from "./mapConfig";

interface MapControlsProps {
  mapStyle: MapStyle;
  showHeatmap: boolean;
  showRadar: boolean;
  onChangeMapStyle: (style: MapStyle) => void;
  onToggleHeatmap: () => void;
  onToggleRadar: () => void;
}

export function MapControls({
  mapStyle,
  showHeatmap,
  showRadar,
  onChangeMapStyle,
  onToggleHeatmap,
  onToggleRadar,
}: MapControlsProps) {
  return (
    <>
      <div className="pointer-events-auto absolute left-3 top-3 z-[400] flex flex-wrap items-center gap-2">
        <div className="flex items-center rounded-xl border border-neutral-200 bg-white/95 p-0.5 shadow-md backdrop-blur-md dark:border-neutral-700/80 dark:bg-[#1a1b1f]/90">
          <button
            type="button"
            onClick={() => onChangeMapStyle("streets")}
            className={`flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold transition-all cursor-pointer ${
              mapStyle === "streets"
                ? "bg-orange-500 text-white shadow-xs"
                : "text-neutral-600 hover:text-neutral-900 dark:text-neutral-300 dark:hover:text-white"
            }`}
          >
            <MapIcon className="h-3.5 w-3.5" />
            Map
          </button>
          <button
            type="button"
            onClick={() => onChangeMapStyle("satellite")}
            className={`flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold transition-all cursor-pointer ${
              mapStyle === "satellite"
                ? "bg-orange-500 text-white shadow-xs"
                : "text-neutral-600 hover:text-neutral-900 dark:text-neutral-300 dark:hover:text-white"
            }`}
          >
            <Globe className="h-3.5 w-3.5" />
            Satellite
          </button>
        </div>

        <button
          type="button"
          onClick={onToggleHeatmap}
          className={`flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold shadow-md backdrop-blur-md transition-all cursor-pointer ${
            showHeatmap
              ? "border-orange-500/50 bg-white/95 text-orange-600 dark:border-orange-500/40 dark:bg-[#1a1b1f]/90 dark:text-orange-400"
              : "border-neutral-200 bg-white/90 text-neutral-600 hover:text-neutral-900 dark:border-neutral-700/80 dark:bg-[#1a1b1f]/80 dark:text-neutral-400 dark:hover:text-neutral-200"
          }`}
        >
          <Flame className="h-3.5 w-3.5" />
          Heatmap {showHeatmap ? "On" : "Off"}
        </button>

        <button
          type="button"
          onClick={onToggleRadar}
          className={`flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold shadow-md backdrop-blur-md transition-all cursor-pointer ${
            showRadar
              ? "border-sky-500/50 bg-white/95 text-sky-600 dark:border-sky-500/40 dark:bg-[#1a1b1f]/90 dark:text-sky-400"
              : "border-neutral-200 bg-white/90 text-neutral-600 hover:text-neutral-900 dark:border-neutral-700/80 dark:bg-[#1a1b1f]/80 dark:text-neutral-400 dark:hover:text-neutral-200"
          }`}
        >
          <CloudSnow className="h-3.5 w-3.5" />
          Live Radar {showRadar ? "On" : "Off"}
        </button>
      </div>

      <div className="pointer-events-auto absolute bottom-3 left-3 z-[400] hidden sm:flex items-center gap-2.5 rounded-xl border border-neutral-200 bg-white/95 px-3 py-1.5 text-[11px] text-neutral-700 shadow-md backdrop-blur-md dark:border-neutral-800/90 dark:bg-[#141518]/90 dark:text-neutral-300">
        <Layers className="h-3.5 w-3.5 text-neutral-500 dark:text-neutral-400" />
        {[0, 1, 2, 3, 4].map((score) => (
          <span key={score} className="flex items-center gap-1">
            <span
              className="h-2.5 w-2.5 rounded-full"
              style={{ backgroundColor: RISK_COLORS[score].hex }}
            />
            {RISK_COLORS[score].label}
          </span>
        ))}
      </div>
    </>
  );
}
