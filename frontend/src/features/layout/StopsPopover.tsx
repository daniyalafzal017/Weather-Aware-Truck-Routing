import { useEffect, useRef, useState } from "react";
import { ChevronDown, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { RISK_COLORS } from "@/lib/risk";
import { formatDistance, formatTemp, type UnitPreferences } from "@/lib/units";
import { formatEta } from "@/lib/utils";
import type { RouteOption } from "@/types/trip";

interface StopsPopoverProps {
  route: RouteOption;
  intervalMiles: number;
  units: UnitPreferences;
  onSelectStop: () => void;
}

export function StopsPopover({ route, intervalMiles, units, onSelectStop }: StopsPopoverProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <div ref={containerRef} className="relative">
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => setOpen((v) => !v)}
        className="gap-1.5"
      >
        <MapPin className="h-3.5 w-3.5 text-orange-500" />
        <span>Stops ({route.checkpoints.length})</span>
        <ChevronDown className={`h-3.5 w-3.5 transition-transform ${open ? "rotate-180" : ""}`} />
      </Button>

      {open && (
        <div className="absolute right-0 top-full z-[900] mt-2 w-80 sm:w-96 rounded-2xl border border-neutral-200 bg-white p-3 shadow-2xl dark:border-neutral-800 dark:bg-[#1a1b1f]">
          <div className="mb-2 flex items-center justify-between border-b border-neutral-200 pb-2 dark:border-neutral-800">
            <span className="text-xs font-bold text-neutral-900 dark:text-white">
              Interval Stops ({formatDistance(intervalMiles, units.distance)})
            </span>
            <span className="text-[11px] text-neutral-500 dark:text-neutral-400">
              {route.checkpoints.length} stops
            </span>
          </div>

          <div className="max-h-72 space-y-1.5 overflow-y-auto pr-1">
            {route.checkpoints.map((cp) => {
              const riskColor = RISK_COLORS[cp.risk.score]?.hex ?? "#10b981";
              return (
                <button
                  key={cp.index}
                  type="button"
                  onClick={() => {
                    onSelectStop();
                    setOpen(false);
                  }}
                  className="flex w-full items-center justify-between gap-2 rounded-xl border border-neutral-200/80 bg-neutral-50/70 px-3 py-2 text-left text-xs transition-colors hover:border-orange-500/50 hover:bg-orange-50/40 dark:border-neutral-800 dark:bg-[#141518] dark:hover:border-orange-500/50 dark:hover:bg-[#22242a] cursor-pointer"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: riskColor }}
                    />
                    <div className="min-w-0">
                      <div className="truncate font-semibold text-neutral-900 dark:text-white">
                        {cp.location_name || formatDistance(cp.distance_miles, units.distance)}
                      </div>
                      <div className="truncate text-[10px] text-neutral-500 dark:text-neutral-400">
                        {formatDistance(cp.distance_miles, units.distance)} • ETA {formatEta(cp.eta)} • {cp.risk.label}
                      </div>
                    </div>
                  </div>

                  <span className="shrink-0 rounded-lg bg-orange-500/15 px-2 py-1 font-mono text-xs font-bold text-orange-600 dark:text-orange-400">
                    {formatTemp(cp.weather.temperature_f, units.temp)}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
