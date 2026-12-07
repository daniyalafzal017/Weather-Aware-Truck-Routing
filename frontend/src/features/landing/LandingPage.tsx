import {
  ArrowRight,
  CloudRain,
  CloudSnow,
  Moon,
  Route as RouteIcon,
  ShieldCheck,
  Sun,
  Truck,
  Wind,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { LandingMapPreview } from "./LandingMapPreview";

interface LandingPageProps {
  theme: "light" | "dark";
  onToggleTheme: () => void;
  onStart: () => void;
}

const FEATURE_PILLS = [
  {
    icon: Wind,
    title: "Wind",
    sub: "Load escalation",
    color: "text-sky-600 dark:text-sky-400",
    border: "border-sky-200/80 dark:border-sky-500/20",
  },
  {
    icon: CloudRain,
    title: "Rain",
    sub: "in/hr intensity",
    color: "text-blue-600 dark:text-blue-400",
    border: "border-blue-200/80 dark:border-blue-500/20",
  },
  {
    icon: CloudSnow,
    title: "Snow",
    sub: "Winter hazards",
    color: "text-indigo-600 dark:text-indigo-400",
    border: "border-indigo-200/80 dark:border-indigo-500/20",
  },
  {
    icon: RouteIcon,
    title: "Via Roads",
    sub: "M-2 / GT / I-70",
    color: "text-orange-600 dark:text-orange-400",
    border: "border-orange-200/80 dark:border-orange-500/20",
  },
];

export function LandingPage({ theme, onToggleTheme, onStart }: LandingPageProps) {
  return (
    <div className="min-h-screen bg-hero-gradient text-neutral-900 transition-colors dark:text-neutral-100 flex flex-col">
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
          <Button type="button" variant="outline" size="sm" onClick={onToggleTheme} className="gap-1.5">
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

      <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col justify-center px-6 py-6 lg:py-10">
        <div className="grid items-center gap-8 lg:grid-cols-12">
          <div className="lg:col-span-5 order-2 lg:order-1">
            <LandingMapPreview onStart={onStart} />
          </div>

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

            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {FEATURE_PILLS.map(({ icon: Icon, title, sub, color, border }) => (
                <div
                  key={title}
                  className={`rounded-xl border bg-white/90 p-2.5 shadow-xs dark:bg-[#1a1b1f] ${border}`}
                >
                  <Icon className={`h-4 w-4 ${color}`} />
                  <div className="mt-1 text-xs font-bold text-neutral-900 dark:text-white">{title}</div>
                  <div className="text-[10px] text-neutral-500 dark:text-neutral-400">{sub}</div>
                </div>
              ))}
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
