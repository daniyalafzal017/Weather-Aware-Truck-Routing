import { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  Compass,
  Home,
  MapPin,
  Moon,
  Route as RouteIcon,
  Settings2,
  ShieldCheck,
  Sun,
  Truck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { LandingPage } from "@/features/landing/LandingPage";
import { TripForm } from "@/features/trip-form/TripForm";
import { RouteMap } from "@/features/route-map/RouteMap";
import { ForecastSlider } from "@/features/forecast-slider/ForecastSlider";
import { RouteComparisonList } from "@/features/route-summary/RouteComparisonList";
import { CheckpointTimeline } from "@/features/route-summary/CheckpointTimeline";
import { RiskRulesCard } from "@/features/route-summary/RiskRulesCard";
import { WeatherConditionCards } from "@/features/route-summary/WeatherConditionCards";
import { LiveWeatherReport } from "@/features/route-summary/LiveWeatherReport";
import { UnitSettingsModal } from "@/features/settings/UnitSettingsModal";
import { analyzeTrip } from "@/lib/api";
import { RISK_COLORS } from "@/lib/risk";
import { formatDistance, formatTemp, loadUnits, type UnitPreferences } from "@/lib/units";
import { formatDuration, formatEta } from "@/lib/utils";
import type { HeatmapMetric, TripAnalyzeRequest, TripAnalyzeResponse } from "@/types/trip";

type Theme = "light" | "dark";

export function App() {
  const [showLanding, setShowLanding] = useState(true);
  const [theme, setTheme] = useState<Theme>(() => {
    const saved = localStorage.getItem("routeshield-theme");
    return saved === "light" ? "light" : "dark";
  });
  const [units, setUnits] = useState<UnitPreferences>(() => loadUnits());
  const [settingsOpen, setSettingsOpen] = useState(false);

  const [activeTab, setActiveTab] = useState("routes");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tripData, setTripData] = useState<TripAnalyzeResponse | null>(null);
  const [selectedRouteId, setSelectedRouteId] = useState<string | null>(null);
  const [forecastHour, setForecastHour] = useState(0);
  const [heatmapMetric, setHeatmapMetric] = useState<HeatmapMetric>("risk");

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle("dark", theme === "dark");
    localStorage.setItem("routeshield-theme", theme);
  }, [theme]);

  useEffect(() => {
    localStorage.setItem("routeshield-units", JSON.stringify(units));
  }, [units]);

  const toggleTheme = () => setTheme((t) => (t === "light" ? "dark" : "light"));

  const handleAnalyze = async (payload: TripAnalyzeRequest) => {
    setLoading(true);
    setError(null);
    try {
      const res = await analyzeTrip(payload);
      setTripData(res);
      setSelectedRouteId(res.recommended_route_id);
      setForecastHour(0);
      setActiveTab("routes");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to analyze trip.");
    } finally {
      setLoading(false);
    }
  };

  const selectedRoute = useMemo(
    () => tripData?.routes.find((r) => r.route_id === selectedRouteId) ?? tripData?.routes[0],
    [tripData, selectedRouteId]
  );

  if (showLanding) {
    return (
      <LandingPage
        theme={theme}
        onToggleTheme={toggleTheme}
        onStart={() => setShowLanding(false)}
      />
    );
  }

  return (
    <div className="min-h-screen bg-hero-gradient text-neutral-900 transition-colors dark:text-neutral-100 flex flex-col lg:h-screen lg:overflow-hidden">
      {/* Top Navbar */}
      <header className="shrink-0 border-b border-neutral-200/90 bg-white/95 px-4 py-2.5 backdrop-blur-md dark:border-neutral-800 dark:bg-[#16171a]">
        <div className="mx-auto flex max-w-[1840px] items-center justify-between">
          <button
            type="button"
            onClick={() => setShowLanding(true)}
            className="flex items-center gap-2.5 text-left cursor-pointer group"
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-orange-500 text-white shadow-md shadow-orange-500/20 transition-transform group-hover:scale-105">
              <Truck className="h-4 w-4" />
            </div>
            <div>
              <h1 className="text-sm font-extrabold tracking-tight text-neutral-900 dark:text-white">
                RouteShield <span className="text-orange-500">Dispatch</span>
              </h1>
              <p className="text-[11px] text-neutral-500 dark:text-neutral-400">
                Weather-Aware Truck Routing &amp; Load Risk Engine
              </p>
            </div>
          </button>

          <div className="flex items-center gap-2">
            {tripData && (
              <div className="hidden md:flex items-center gap-2 rounded-full border border-neutral-200 bg-neutral-100 px-3 py-1 text-[11px] text-neutral-700 dark:border-neutral-800 dark:bg-[#1e2024] dark:text-neutral-300">
                <MapPin className="h-3 w-3 text-orange-500" />
                <span className="max-w-[260px] truncate font-medium">
                  {tripData.trip.origin.label} → {tripData.trip.destination.label}
                </span>
                <span className="rounded bg-orange-500/15 px-1.5 py-0.5 font-mono text-[10px] font-bold text-orange-600 dark:text-orange-400">
                  {tripData.trip.load_weight_lbs.toLocaleString()} lb
                </span>
              </div>
            )}

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setShowLanding(true)}
              className="hidden sm:inline-flex gap-1.5"
            >
              <Home className="h-3.5 w-3.5" />
              Home
            </Button>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setSettingsOpen(true)}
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
              onClick={toggleTheme}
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

        {/* Interval Stops & Temperature Strip */}
        {tripData && selectedRoute && (
          <div className="mx-auto mt-2 flex max-w-[1840px] items-center gap-2 border-t border-neutral-200/70 pt-2 dark:border-neutral-800/80">
            <span className="shrink-0 text-[11px] font-semibold text-neutral-500 dark:text-neutral-400">
              Stops ({formatDistance(tripData.trip.sample_interval_miles, units.distance)}):
            </span>
            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
              {selectedRoute.checkpoints.map((cp) => {
                const riskColor = RISK_COLORS[cp.risk.score]?.hex ?? "#10b981";
                return (
                  <button
                    key={cp.index}
                    type="button"
                    onClick={() => setActiveTab("checkpoints")}
                    title={`ETA ${formatEta(cp.eta)} • ${cp.risk.label}`}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-neutral-200 bg-neutral-50 px-2.5 py-0.5 font-mono text-[11px] text-neutral-700 transition-colors hover:border-orange-500/50 hover:text-orange-600 dark:border-neutral-800 dark:bg-[#1e2024] dark:text-neutral-200 dark:hover:border-orange-500/50 dark:hover:text-orange-300 cursor-pointer"
                  >
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: riskColor }}
                    />
                    <span className="font-semibold">
                      {formatDistance(cp.distance_miles, units.distance)}
                    </span>
                    <span className="text-neutral-400">•</span>
                    <span className="font-bold text-orange-600 dark:text-orange-400">
                      {formatTemp(cp.weather.temperature_f, units.temp)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </header>

      {/* Main Responsive Workspace with Left Icon Rail */}
      <main className="mx-auto flex w-full max-w-[1840px] flex-1 flex-col gap-3 p-3 lg:flex-row lg:overflow-hidden">
        {/* Slim Icon Rail (Desktop) */}
        <nav className="hidden lg:flex w-13 shrink-0 flex-col items-center justify-between rounded-2xl border border-neutral-200/90 bg-white py-3 shadow-xs dark:border-neutral-800 dark:bg-[#1a1b1f]">
          <div className="flex flex-col items-center gap-2">
            <button
              type="button"
              onClick={() => setShowLanding(true)}
              title="Landing Page"
              className="flex h-9 w-9 items-center justify-center rounded-xl text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900 dark:text-neutral-400 dark:hover:bg-neutral-800 dark:hover:text-white cursor-pointer"
            >
              <Home className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("routes")}
              title="Routes"
              className={`flex h-9 w-9 items-center justify-center rounded-xl transition-all cursor-pointer ${
                activeTab === "routes"
                  ? "bg-orange-500 text-white shadow-md shadow-orange-500/25"
                  : "text-neutral-500 hover:bg-neutral-100 dark:text-neutral-400 dark:hover:bg-neutral-800"
              }`}
            >
              <RouteIcon className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => selectedRoute && setActiveTab("checkpoints")}
              title="Checkpoints"
              disabled={!selectedRoute}
              className={`flex h-9 w-9 items-center justify-center rounded-xl transition-all cursor-pointer disabled:opacity-40 ${
                activeTab === "checkpoints"
                  ? "bg-orange-500 text-white shadow-md shadow-orange-500/25"
                  : "text-neutral-500 hover:bg-neutral-100 dark:text-neutral-400 dark:hover:bg-neutral-800"
              }`}
            >
              <Compass className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("rules")}
              title="Risk & Load Rules"
              className={`flex h-9 w-9 items-center justify-center rounded-xl transition-all cursor-pointer ${
                activeTab === "rules"
                  ? "bg-orange-500 text-white shadow-md shadow-orange-500/25"
                  : "text-neutral-500 hover:bg-neutral-100 dark:text-neutral-400 dark:hover:bg-neutral-800"
              }`}
            >
              <ShieldCheck className="h-4 w-4" />
            </button>
          </div>
          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            title="Units & Settings"
            className="flex h-9 w-9 items-center justify-center rounded-xl text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900 dark:text-neutral-400 dark:hover:bg-neutral-800 dark:hover:text-white cursor-pointer"
          >
            <Settings2 className="h-4 w-4" />
          </button>
        </nav>

        {/* Left Control & Analysis Sidebar */}
        <aside className="flex w-full shrink-0 flex-col gap-3 lg:w-[415px] lg:overflow-y-auto lg:pr-1">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-sm">
                <Compass className="h-4 w-4 text-orange-500" />
                Trip Parameters
              </CardTitle>
            </CardHeader>
            <CardContent>
              <TripForm loading={loading} onSubmit={handleAnalyze} />
              {error && (
                <div className="mt-3 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-2.5 text-xs text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="flex-1">
            <CardContent className="pt-3">
              <Tabs value={activeTab} onValueChange={setActiveTab}>
                <TabsList className="grid w-full grid-cols-3">
                  <TabsTrigger value="routes">
                    Routes {tripData ? `(${tripData.routes.length})` : ""}
                  </TabsTrigger>
                  <TabsTrigger value="checkpoints" disabled={!selectedRoute}>
                    Checkpoints {selectedRoute ? `(${selectedRoute.checkpoints.length})` : ""}
                  </TabsTrigger>
                  <TabsTrigger value="rules">Risk Rules</TabsTrigger>
                </TabsList>

                <TabsContent value="routes">
                  {tripData ? (
                    <>
                      {selectedRoute && (
                        <div className="mb-3 rounded-xl border border-neutral-200/90 bg-neutral-50 p-3 dark:border-neutral-800 dark:bg-[#141518]">
                          <div className="flex items-center justify-between gap-2">
                            <span className="rounded bg-orange-500/15 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-orange-600 dark:text-orange-400">
                              Selected Corridor
                            </span>
                            <span className="font-mono text-[11px] text-neutral-500 dark:text-neutral-400">
                              ETA {formatEta(selectedRoute.estimated_arrival)}
                            </span>
                          </div>
                          <div className="mt-1 text-sm font-bold text-neutral-900 dark:text-white">
                            {selectedRoute.name}
                          </div>
                          <div className="mt-1 flex items-center gap-3 font-mono text-xs text-neutral-600 dark:text-neutral-300">
                            <span>{formatDistance(selectedRoute.distance_miles, units.distance)}</span>
                            <span>•</span>
                            <span>{formatDuration(selectedRoute.duration_minutes)}</span>
                            <span>•</span>
                            <span>Avg Risk {selectedRoute.risk_summary.average_risk.toFixed(2)}</span>
                          </div>
                        </div>
                      )}
                      <WeatherConditionCards route={selectedRoute} units={units} />
                      <LiveWeatherReport points={tripData.live_weather} units={units} />
                      <RouteComparisonList
                        routes={tripData.routes}
                        selectedRouteId={selectedRoute?.route_id ?? null}
                        onSelectRoute={setSelectedRouteId}
                        units={units}
                      />
                    </>
                  ) : (
                    <div className="rounded-xl border border-dashed border-neutral-300 p-6 text-center text-xs text-neutral-500 dark:border-neutral-800 dark:text-neutral-400">
                      Enter origin, destination, departure time, and load weight to compare 3
                      weather-scored routes.
                    </div>
                  )}
                </TabsContent>

                <TabsContent value="checkpoints">
                  <CheckpointTimeline route={selectedRoute} units={units} />
                </TabsContent>

                <TabsContent value="rules">
                  <RiskRulesCard />
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>
        </aside>

        {/* Right Map & 0-48h Forecast Timeline */}
        <section className="flex flex-1 flex-col gap-3 lg:min-h-0">
          <div className="h-[420px] sm:h-[480px] lg:h-auto lg:flex-1 lg:min-h-0">
            <RouteMap
              origin={tripData?.trip.origin}
              destination={tripData?.trip.destination}
              routes={tripData?.routes ?? []}
              selectedRouteId={selectedRoute?.route_id ?? null}
              onSelectRoute={setSelectedRouteId}
              heatmap={tripData?.heatmap ?? null}
              forecastHour={forecastHour}
              heatmapMetric={heatmapMetric}
              theme={theme}
              units={units}
            />
          </div>

          <ForecastSlider
            heatmap={tripData?.heatmap ?? null}
            forecastHour={forecastHour}
            onChangeHour={setForecastHour}
            metric={heatmapMetric}
            onChangeMetric={setHeatmapMetric}
          />
        </section>
      </main>

      <UnitSettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        units={units}
        onChange={setUnits}
      />
    </div>
  );
}
export default App;
