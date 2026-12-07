import { useEffect, useMemo, useState } from "react";
import { AlertCircle, Compass } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { LandingPage } from "@/features/landing/LandingPage";
import { Navbar } from "@/features/layout/Navbar";
import { SidebarRail } from "@/features/layout/SidebarRail";
import { TripForm } from "@/features/trip-form/TripForm";
import { RouteMap } from "@/features/route-map/RouteMap";
import { ForecastSlider } from "@/features/forecast-slider/ForecastSlider";
import { RouteComparisonList } from "@/features/route-summary/RouteComparisonList";
import { CheckpointTimeline } from "@/features/route-summary/CheckpointTimeline";
import { RiskRulesCard } from "@/features/route-summary/RiskRulesCard";
import { WeatherConditionCards } from "@/features/route-summary/WeatherConditionCards";
import { SelectedRouteBanner } from "@/features/route-summary/SelectedRouteBanner";
import { UnitSettingsModal } from "@/features/settings/UnitSettingsModal";
import { analyzeTrip } from "@/lib/api";
import { loadUnits, type UnitPreferences } from "@/lib/units";
import type { HeatmapMetric, TripAnalyzeRequest, TripAnalyzeResponse } from "@/types/trip";

type Theme = "light" | "dark";

export function App() {
  const [showLanding, setShowLanding] = useState(true);
  const [theme, setTheme] = useState<Theme>(() =>
    localStorage.getItem("routeshield-theme") === "light" ? "light" : "dark"
  );
  const [units, setUnits] = useState<UnitPreferences>(() => loadUnits());
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);

  const [activeTab, setActiveTab] = useState("routes");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tripData, setTripData] = useState<TripAnalyzeResponse | null>(null);
  const [selectedRouteId, setSelectedRouteId] = useState<string | null>(null);
  const [forecastHour, setForecastHour] = useState(0);
  const [heatmapMetric, setHeatmapMetric] = useState<HeatmapMetric>("risk");

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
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
      <Navbar
        theme={theme}
        units={units}
        sidebarOpen={sidebarOpen}
        tripData={tripData}
        selectedRoute={selectedRoute}
        onToggleSidebar={() => setSidebarOpen((v) => !v)}
        onToggleTheme={toggleTheme}
        onOpenLanding={() => setShowLanding(true)}
        onOpenSettings={() => setSettingsOpen(true)}
        onSelectCheckpointsTab={() => {
          setSidebarOpen(true);
          setActiveTab("checkpoints");
        }}
      />

      <main className="mx-auto flex w-full max-w-[1840px] flex-1 flex-col gap-3 p-3 lg:flex-row lg:overflow-hidden">
        <SidebarRail
          activeTab={activeTab}
          hasSelectedRoute={Boolean(selectedRoute)}
          onSelectTab={(tab) => {
            setSidebarOpen(true);
            setActiveTab(tab);
          }}
          onOpenHome={() => setShowLanding(true)}
          onOpenSettings={() => setSettingsOpen(true)}
        />

        {sidebarOpen && (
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
                      <SelectedRouteBanner
                        route={selectedRoute}
                        loadWeightLbs={tripData.trip.load_weight_lbs}
                        units={units}
                      />
                      <WeatherConditionCards route={selectedRoute} units={units} />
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
        )}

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
