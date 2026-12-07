import {
  Home,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Settings2,
  Sun,
  Truck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { StopsPopover } from "./StopsPopover";
import type { UnitPreferences } from "@/lib/units";
import type { RouteOption, TripAnalyzeResponse } from "@/types/trip";

interface NavbarProps {
  theme: "light" | "dark";
  units: UnitPreferences;
  sidebarOpen: boolean;
  tripData: TripAnalyzeResponse | null;
  selectedRoute: RouteOption | undefined;
  onToggleSidebar: () => void;
  onToggleTheme: () => void;
  onOpenLanding: () => void;
  onOpenSettings: () => void;
  onSelectCheckpointsTab: () => void;
}

export function Navbar({
  theme,
  units,
  sidebarOpen,
  tripData,
  selectedRoute,
  onToggleSidebar,
  onToggleTheme,
  onOpenLanding,
  onOpenSettings,
  onSelectCheckpointsTab,
}: NavbarProps) {
  return (
    <header className="relative z-[1100] shrink-0 border-b border-neutral-200/90 bg-white/95 px-4 py-2.5 backdrop-blur-md dark:border-neutral-800 dark:bg-[#16171a]">
      <div className="mx-auto flex max-w-[1840px] items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={onToggleSidebar}
            title={sidebarOpen ? "Close sidebar" : "Open sidebar"}
            aria-label={sidebarOpen ? "Close sidebar" : "Open sidebar"}
            className="h-8 w-8"
          >
            {sidebarOpen ? (
              <PanelLeftClose className="h-4 w-4 text-orange-500" />
            ) : (
              <PanelLeftOpen className="h-4 w-4 text-orange-500" />
            )}
          </Button>

          <button
            type="button"
            onClick={onOpenLanding}
            className="flex items-center gap-2.5 text-left cursor-pointer group"
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-orange-500 text-white shadow-md shadow-orange-500/20 transition-transform group-hover:scale-105">
              <Truck className="h-4 w-4" />
            </div>
            <div>
              <h1 className="text-sm font-extrabold tracking-tight text-neutral-900 dark:text-white">
                RouteShield <span className="text-orange-500">Dispatch</span>
              </h1>
              <p className="hidden xl:block text-[11px] text-neutral-500 dark:text-neutral-400">
                Weather-Aware Truck Routing &amp; Load Risk Engine
              </p>
            </div>
          </button>
        </div>

        {/* Separate From & To Location Pills */}
        {tripData && (
          <div className="hidden md:flex items-center gap-2">
            <div className="flex items-center gap-1.5 rounded-full border border-neutral-200 bg-neutral-100 px-2.5 py-1 text-[11px] text-neutral-700 dark:border-neutral-800 dark:bg-[#1e2024] dark:text-neutral-300">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              <span className="font-semibold text-neutral-500 dark:text-neutral-400">From:</span>
              <span className="max-w-[140px] truncate font-medium">
                {tripData.trip.origin.label}
              </span>
            </div>
            <div className="flex items-center gap-1.5 rounded-full border border-neutral-200 bg-neutral-100 px-2.5 py-1 text-[11px] text-neutral-700 dark:border-neutral-800 dark:bg-[#1e2024] dark:text-neutral-300">
              <span className="h-2 w-2 rounded-full bg-rose-500" />
              <span className="font-semibold text-neutral-500 dark:text-neutral-400">To:</span>
              <span className="max-w-[140px] truncate font-medium">
                {tripData.trip.destination.label}
              </span>
            </div>
          </div>
        )}

        <div className="flex items-center gap-2">
          {tripData && selectedRoute && (
            <StopsPopover
              route={selectedRoute}
              intervalMiles={tripData.trip.sample_interval_miles}
              units={units}
              onSelectStop={onSelectCheckpointsTab}
            />
          )}

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onOpenLanding}
            className="hidden sm:inline-flex gap-1.5"
          >
            <Home className="h-3.5 w-3.5" />
            Home
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onOpenSettings}
            aria-label="Open unit settings"
            className="gap-1.5"
          >
            <Settings2 className="h-3.5 w-3.5 text-orange-500" />
            <span className="hidden sm:inline">
              Units ({units.temp === "C" ? "°C" : "°F"}/{units.distance})
            </span>
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onToggleTheme}
            aria-label="Toggle light or dark theme"
            className="gap-1.5"
          >
            {theme === "light" ? (
              <>
                <Moon className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Dark</span>
              </>
            ) : (
              <>
                <Sun className="h-3.5 w-3.5 text-amber-400" />
                <span className="hidden sm:inline">Light</span>
              </>
            )}
          </Button>
        </div>
      </div>
    </header>
  );
}
