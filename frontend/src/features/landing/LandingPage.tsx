import {
  ArrowRight,
  CloudRain,
  CloudSnow,
  Globe,
  Map as MapIcon,
  Minus,
  Moon,
  Plus,
  Route as RouteIcon,
  ShieldCheck,
  SlidersHorizontal,
  Sun,
  Truck,
  Wind,
} from "lucide-react";
import { Button } from "@/components/ui/button";

interface LandingPageProps {
  theme: "light" | "dark";
  onToggleTheme: () => void;
  onStart: () => void;
}

export function LandingPage({ theme, onToggleTheme, onStart }: LandingPageProps) {
  return (
    <div className="min-h-screen bg-hero-gradient text-neutral-900 transition-colors dark:text-neutral-100 flex flex-col">
      {/* Top Bar */}
      <header className="mx-auto flex w-full max-w-7xl items-center justify-between px-6 py-5">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-500 text-white shadow-lg shadow-orange-500/25">
            <Truck className="h-5 w-5" />
          </div>
          <div>
            <span className="text-base font-extrabold tracking-tight text-neutral-900 dark:text-white">
              RouteShield
            </span>
            <span className="ml-1.5 rounded-md bg-orange-500/15 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-orange-600 dark:text-orange-400">
              Dispatch
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onToggleTheme}
            className="gap-1.5"
          >
            {theme === "light" ? (
              <>
                <Moon className="h-3.5 w-3.5" />
                <span>Dark</span>
              </>
            ) : (
              <>
                <Sun className="h-3.5 w-3.5 text-amber-400" />
                <span>Light</span>
              </>
            )}
          </Button>
          <Button type="button" size="sm" onClick={onStart}>
            Launch App
            <ArrowRight className="h-3.5 w-3.5" />
          </Button>
        </div>
      </header>

      {/* Hero Section: Left = Reference-style Map Visual, Right = Copy + Real Truck + Start */}
      <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col justify-center px-6 py-6 lg:py-10">
        <div className="grid items-center gap-8 lg:grid-cols-12">
          {/* LEFT SIDE: Sleek Corridor Map Card (Matching Reference Image) */}
          <div className="lg:col-span-5 order-2 lg:order-1">
            <div className="relative h-[460px] sm:h-[520px] w-full overflow-hidden rounded-3xl border border-neutral-200/90 bg-gradient-to-br from-[#2b343b] via-[#1f262b] to-[#161b1f] shadow-2xl shadow-neutral-900/15 dark:border-neutral-800 dark:shadow-black/60">
              {/* Top-left map/globe pills */}
              <div className="absolute left-4 top-4 z-10 flex items-center gap-2">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-white/10 text-white backdrop-blur-md">
                  <MapIcon className="h-4 w-4" />
                </span>
                <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-neutral-300 backdrop-blur-md">
                  <Globe className="h-4 w-4" />
                </span>
              </div>

              {/* Top-right orange '+' CTA button */}
              <button
                type="button"
                onClick={onStart}
                title="Start New Route"
                className="absolute right-4 top-4 z-10 flex h-10 w-10 items-center justify-center rounded-xl bg-orange-500 text-white shadow-lg shadow-orange-500/35 transition-transform hover:scale-105 hover:bg-orange-400 cursor-pointer"
              >
                <Plus className="h-5 w-5" />
              </button>

              {/* Stylized Vector Map & Glowing Orange Route Arcs */}
              <svg
                viewBox="0 0 420 520"
                className="h-full w-full select-none"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                {/* Subtle continent / landmass silhouettes */}
                <path
                  d="M65 110 L135 88 L215 70 L285 95 L325 145 L305 215 L265 275 L235 335 L205 385 L182 340 L155 290 L110 235 L68 185 Z"
                  fill="#3a454d"
                  fillOpacity="0.68"
                />
                <path
                  d="M235 335 L265 375 L252 440 L215 415 Z"
                  fill="#3a454d"
                  fillOpacity="0.45"
                />
                <path
                  d="M42 135 L95 118 L120 158 L82 195 L38 175 Z"
                  fill="#495761"
                  fillOpacity="0.85"
                />

                {/* Glowing orange route arcs */}
                <path
                  d="M78 148 Q 145 128 208 118"
                  stroke="#f97316"
                  strokeWidth="2"
                  strokeOpacity="0.85"
                />
                <path
                  d="M78 148 Q 112 195 104 238"
                  stroke="#f97316"
                  strokeWidth="1.8"
                  strokeOpacity="0.7"
                />
                <path
                  d="M78 148 Q 185 215 232 365"
                  stroke="#f97316"
                  strokeWidth="2.2"
                  strokeOpacity="0.9"
                />

                {/* Route Waypoint Nodes */}
                {/* Active Origin Glow */}
                <circle cx="78" cy="148" r="14" fill="#f97316" fillOpacity="0.25" />
                <circle cx="78" cy="148" r="8" fill="#f97316" />
                <circle cx="78" cy="148" r="3" fill="#ffffff" />

                {/* Destination / Checkpoint Nodes */}
                <circle cx="208" cy="118" r="10" stroke="#f97316" strokeOpacity="0.5" strokeWidth="1.5" />
                <circle cx="208" cy="118" r="4" fill="#ffffff" />

                <circle cx="104" cy="238" r="10" stroke="#f97316" strokeOpacity="0.5" strokeWidth="1.5" />
                <circle cx="104" cy="238" r="4" fill="#ffffff" />

                <circle cx="232" cy="365" r="11" stroke="#f97316" strokeOpacity="0.6" strokeWidth="1.5" />
                <circle cx="232" cy="365" r="4.5" fill="#ffffff" />
              </svg>

              {/* Bottom-left Compass Rose Dial */}
              <div className="absolute bottom-5 left-5 z-10 flex h-24 w-24 items-center justify-center rounded-full border border-white/15 bg-black/35 backdrop-blur-md shadow-xl">
                <span className="absolute top-1.5 text-[10px] font-bold text-orange-400">N</span>
                <span className="absolute bottom-1.5 text-[10px] font-semibold text-neutral-400">S</span>
                <span className="absolute left-2 text-[10px] font-semibold text-neutral-400">W</span>
                <span className="absolute right-2 text-[10px] font-semibold text-neutral-400">E</span>
                <div className="h-11 w-11 rounded-full bg-white shadow-inner ring-4 ring-white/15" />
              </div>

              {/* Bottom-right Map Controls */}
              <div className="absolute bottom-5 right-4 z-10 flex flex-col gap-2">
                <button
                  type="button"
                  onClick={onStart}
                  aria-label="Open route filters"
                  className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-white/10 text-neutral-200 backdrop-blur-md hover:bg-white/20 cursor-pointer"
                >
                  <SlidersHorizontal className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={onStart}
                  aria-label="Zoom in"
                  className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-white/10 text-neutral-200 backdrop-blur-md hover:bg-white/20 cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={onStart}
                  aria-label="Zoom out"
                  className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-white/10 text-neutral-200 backdrop-blur-md hover:bg-white/20 cursor-pointer"
                >
                  <Minus className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>

          {/* RIGHT SIDE: Hero Copy, Real Truck Photo & Start Button */}
          <div className="lg:col-span-7 order-1 lg:order-2 space-y-5">
            <div className="inline-flex items-center gap-2 rounded-full border border-orange-200 bg-orange-50 px-3 py-1 text-xs font-semibold text-orange-700 dark:border-orange-500/30 dark:bg-orange-500/10 dark:text-orange-300">
              <span className="h-2 w-2 rounded-full bg-orange-500 animate-pulse" />
              Real-Time Weather &amp; Load-Weight Truck Routing
            </div>

            <h1 className="text-4xl font-extrabold tracking-tight text-neutral-900 sm:text-5xl lg:leading-[1.08] dark:text-white">
              Choose the{" "}
              <span className="bg-gradient-to-r from-orange-500 to-amber-500 bg-clip-text text-transparent">
                Safest Corridor
              </span>{" "}
              for Every Load.
            </h1>

            <p className="max-w-2xl text-base leading-relaxed text-neutral-600 dark:text-neutral-400">
              Compare 3 live driving routes with ETA-matched weather sampling every 10, 25, or 50
              miles, automatic heavy-load wind escalation, and an interactive 0–48 hour corridor
              heatmap.
            </p>

            {/* Real Truck Showcase Card */}
            <div className="overflow-hidden rounded-2xl border border-neutral-200/90 bg-white p-3 shadow-md dark:border-neutral-800 dark:bg-[#1a1b1f]">
              <div className="grid items-center gap-4 sm:grid-cols-12">
                <div className="sm:col-span-7 overflow-hidden rounded-xl bg-neutral-100 dark:bg-[#141518]">
                  <img
                    src="/truck-hero.jpg"
                    alt="Heavy-duty commercial semi-truck"
                    className="h-44 w-full object-cover object-center"
                  />
                </div>
                <div className="sm:col-span-5 space-y-2.5 pr-1">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-orange-600 dark:text-orange-400">
                    Load-Aware Dispatch
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="rounded-xl bg-neutral-50 p-2.5 dark:bg-[#141518]">
                      <div className="text-[10px] text-neutral-500">Routes</div>
                      <div className="font-mono text-base font-bold text-neutral-900 dark:text-white">
                        3 Options
                      </div>
                    </div>
                    <div className="rounded-xl bg-neutral-50 p-2.5 dark:bg-[#141518]">
                      <div className="text-[10px] text-neutral-500">Heatmap</div>
                      <div className="font-mono text-base font-bold text-neutral-900 dark:text-white">
                        0–48h
                      </div>
                    </div>
                  </div>
                  <Button
                    type="button"
                    size="lg"
                    onClick={onStart}
                    className="w-full shadow-lg shadow-orange-500/25"
                  >
                    Start Routing
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </div>

            {/* Weather & Routing Feature Pills */}
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              <div className="rounded-xl border border-sky-200/80 bg-white/90 p-2.5 shadow-xs dark:border-sky-500/20 dark:bg-[#1a1b1f]">
                <Wind className="h-4 w-4 text-sky-600 dark:text-sky-400" />
                <div className="mt-1 text-xs font-bold text-neutral-900 dark:text-white">Wind</div>
                <div className="text-[10px] text-neutral-500 dark:text-neutral-400">
                  Load escalation
                </div>
              </div>
              <div className="rounded-xl border border-blue-200/80 bg-white/90 p-2.5 shadow-xs dark:border-blue-500/20 dark:bg-[#1a1b1f]">
                <CloudRain className="h-4 w-4 text-blue-600 dark:text-blue-400" />
                <div className="mt-1 text-xs font-bold text-neutral-900 dark:text-white">Rain</div>
                <div className="text-[10px] text-neutral-500 dark:text-neutral-400">
                  in/hr intensity
                </div>
              </div>
              <div className="rounded-xl border border-indigo-200/80 bg-white/90 p-2.5 shadow-xs dark:border-indigo-500/20 dark:bg-[#1a1b1f]">
                <CloudSnow className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
                <div className="mt-1 text-xs font-bold text-neutral-900 dark:text-white">Snow</div>
                <div className="text-[10px] text-neutral-500 dark:text-neutral-400">
                  Winter hazards
                </div>
              </div>
              <div className="rounded-xl border border-orange-200/80 bg-white/90 p-2.5 shadow-xs dark:border-orange-500/20 dark:bg-[#1a1b1f]">
                <RouteIcon className="h-4 w-4 text-orange-600 dark:text-orange-400" />
                <div className="mt-1 text-xs font-bold text-neutral-900 dark:text-white">Via Roads</div>
                <div className="text-[10px] text-neutral-500 dark:text-neutral-400">
                  M-2 / GT / I-70
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 text-xs font-medium text-neutral-500 dark:text-neutral-400">
              <ShieldCheck className="h-4 w-4 text-emerald-500" />
              100% Free OpenStreetMap, OSRM &amp; Open-Meteo — No API keys required
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
