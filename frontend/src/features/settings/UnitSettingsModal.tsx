import { Settings2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { UnitPreferences } from "@/lib/units";

interface UnitSettingsModalProps {
  open: boolean;
  onClose: () => void;
  units: UnitPreferences;
  onChange: (next: UnitPreferences) => void;
}

export function UnitSettingsModal({ open, onClose, units, onChange }: UnitSettingsModalProps) {
  if (!open) return null;

  const setField = <K extends keyof UnitPreferences>(key: K, val: UnitPreferences[K]) => {
    onChange({ ...units, [key]: val });
  };

  const applyPreset = (preset: "imperial" | "metric") => {
    if (preset === "imperial") {
      onChange({ temp: "F", distance: "mi", wind: "mph", precip: "in" });
    } else {
      onChange({ temp: "C", distance: "km", wind: "kmh", precip: "mm" });
    }
  };

  return (
    <div
      className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl border border-neutral-200 bg-white p-5 shadow-2xl dark:border-neutral-800 dark:bg-[#1a1b1f]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-neutral-200 pb-3 dark:border-neutral-800">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-orange-500/15 text-orange-500">
              <Settings2 className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-sm font-bold text-neutral-900 dark:text-white">
                Display Units &amp; Settings
              </h2>
              <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                Customize temperature, distance, wind &amp; precipitation units
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900 dark:hover:bg-neutral-800 dark:hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 space-y-4">
          {/* Quick Presets */}
          <div className="grid grid-cols-2 gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => applyPreset("imperial")}
              className="justify-center text-xs"
            >
              US Imperial (°F, mi, mph)
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => applyPreset("metric")}
              className="justify-center text-xs"
            >
              Metric (°C, km, km/h)
            </Button>
          </div>

          <div className="space-y-3">
            {/* Temperature */}
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-neutral-700 dark:text-neutral-200">
                Temperature
              </span>
              <div className="grid grid-cols-2 gap-1 rounded-xl border border-neutral-200 bg-neutral-100 p-1 dark:border-neutral-800 dark:bg-[#141518]">
                {(["F", "C"] as const).map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setField("temp", opt)}
                    className={cn(
                      "rounded-lg px-3 py-1 text-xs font-semibold transition-all cursor-pointer",
                      units.temp === opt
                        ? "bg-orange-500 text-white shadow-xs"
                        : "text-neutral-600 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-white"
                    )}
                  >
                    {opt === "F" ? "Fahrenheit (°F)" : "Celsius (°C)"}
                  </button>
                ))}
              </div>
            </div>

            {/* Distance */}
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-neutral-700 dark:text-neutral-200">
                Distance
              </span>
              <div className="grid grid-cols-2 gap-1 rounded-xl border border-neutral-200 bg-neutral-100 p-1 dark:border-neutral-800 dark:bg-[#141518]">
                {(["mi", "km"] as const).map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setField("distance", opt)}
                    className={cn(
                      "rounded-lg px-3 py-1 text-xs font-semibold transition-all cursor-pointer",
                      units.distance === opt
                        ? "bg-orange-500 text-white shadow-xs"
                        : "text-neutral-600 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-white"
                    )}
                  >
                    {opt === "mi" ? "Miles (mi)" : "Kilometers (km)"}
                  </button>
                ))}
              </div>
            </div>

            {/* Wind Speed */}
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-neutral-700 dark:text-neutral-200">
                Wind Speed
              </span>
              <div className="grid grid-cols-2 gap-1 rounded-xl border border-neutral-200 bg-neutral-100 p-1 dark:border-neutral-800 dark:bg-[#141518]">
                {(["mph", "kmh"] as const).map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setField("wind", opt)}
                    className={cn(
                      "rounded-lg px-3 py-1 text-xs font-semibold transition-all cursor-pointer",
                      units.wind === opt
                        ? "bg-orange-500 text-white shadow-xs"
                        : "text-neutral-600 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-white"
                    )}
                  >
                    {opt === "mph" ? "mph" : "km/h"}
                  </button>
                ))}
              </div>
            </div>

            {/* Precipitation */}
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-neutral-700 dark:text-neutral-200">
                Rain &amp; Snow Rate
              </span>
              <div className="grid grid-cols-2 gap-1 rounded-xl border border-neutral-200 bg-neutral-100 p-1 dark:border-neutral-800 dark:bg-[#141518]">
                {(["in", "mm"] as const).map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setField("precip", opt)}
                    className={cn(
                      "rounded-lg px-3 py-1 text-xs font-semibold transition-all cursor-pointer",
                      units.precip === opt
                        ? "bg-orange-500 text-white shadow-xs"
                        : "text-neutral-600 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-white"
                    )}
                  >
                    {opt === "in" ? "in/hr" : "mm/hr"}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="mt-5 flex justify-end">
          <Button type="button" size="sm" onClick={onClose}>
            Done
          </Button>
        </div>
      </div>
    </div>
  );
}
