import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import { CloudSnow, Flame, Globe, Layers, Map as MapIcon } from "lucide-react";
import { CorridorHeatmapLayer } from "./CorridorHeatmapLayer";
import { RISK_COLORS, ROUTE_PALETTE } from "@/lib/risk";
import {
  formatDistance,
  formatPrecip,
  formatTemp,
  formatWind,
  type UnitPreferences,
} from "@/lib/units";
import { formatEta } from "@/lib/utils";
import type {
  GeoLocation,
  HeatmapData,
  HeatmapMetric,
  RouteOption,
} from "@/types/trip";

interface RouteMapProps {
  origin?: GeoLocation;
  destination?: GeoLocation;
  routes: RouteOption[];
  selectedRouteId: string | null;
  onSelectRoute: (routeId: string) => void;
  heatmap: HeatmapData | null;
  forecastHour: number;
  heatmapMetric: HeatmapMetric;
  theme: "light" | "dark";
  units: UnitPreferences;
}

type MapStyle = "streets" | "satellite";

const TILE_URLS = {
  osm: "https://tile.openstreetmap.org/{z}/{x}/{y}.png",
  satellite:
    "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
};

export function RouteMap({
  origin,
  destination,
  routes,
  selectedRouteId,
  onSelectRoute,
  heatmap,
  forecastHour,
  heatmapMetric,
  theme,
  units,
}: RouteMapProps) {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const radarLayerRef = useRef<L.TileLayer | null>(null);
  const routeLayerRef = useRef<L.LayerGroup | null>(null);
  const checkpointLayerRef = useRef<L.LayerGroup | null>(null);
  const heatmapLayerRef = useRef<CorridorHeatmapLayer | null>(null);
  const lastTripKeyRef = useRef<string>("");

  const [showHeatmap, setShowHeatmap] = useState(true);
  const [showRadar, setShowRadar] = useState(true);
  const [mapStyle, setMapStyle] = useState<MapStyle>("streets");

  // Initialize Leaflet map once
  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [39.8283, -98.5795], // US center
      zoom: 4,
      zoomControl: false,
      attributionControl: false,
      preferCanvas: true,
    });

    L.control.zoom({ position: "topright" }).addTo(map);

    const tileLayer = L.tileLayer(TILE_URLS.osm, {
      attribution: "&copy; OpenStreetMap contributors",
      maxZoom: 19,
    }).addTo(map);

    const hmLayer = new CorridorHeatmapLayer();
    hmLayer.addTo(map);

    const routeGroup = L.layerGroup().addTo(map);
    const cpGroup = L.layerGroup().addTo(map);

    mapRef.current = map;
    tileLayerRef.current = tileLayer;
    heatmapLayerRef.current = hmLayer;
    routeLayerRef.current = routeGroup;
    checkpointLayerRef.current = cpGroup;

    // Ensure proper sizing on mobile & responsive containers
    const resizeTimer = window.setTimeout(() => {
      map.invalidateSize();
    }, 150);

    const handleResize = () => map.invalidateSize();
    window.addEventListener("resize", handleResize);

    return () => {
      window.clearTimeout(resizeTimer);
      window.removeEventListener("resize", handleResize);
      map.remove();
      mapRef.current = null;
      tileLayerRef.current = null;
    };
  }, []);

  // Swap tile layer cleanly when theme or mapStyle changes (100% free, no API key)
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current);
    }

    const url = mapStyle === "satellite" ? TILE_URLS.satellite : TILE_URLS.osm;

    const attribution =
      mapStyle === "satellite"
        ? "Tiles &copy; Esri"
        : "&copy; OpenStreetMap contributors";

    const nextLayer = L.tileLayer(url, {
      attribution,
      maxZoom: 19,
    });
    nextLayer.addTo(map);
    nextLayer.bringToBack();
    tileLayerRef.current = nextLayer;
  }, [theme, mapStyle]);

  // Update routes & checkpoints when routes, selectedRouteId, or theme change
  useEffect(() => {
    const map = mapRef.current;
    const routeGroup = routeLayerRef.current;
    const cpGroup = checkpointLayerRef.current;
    if (!map || !routeGroup || !cpGroup) return;

    routeGroup.clearLayers();
    cpGroup.clearLayers();

    if (!routes.length) return;

    const allBounds = L.latLngBounds([]);
    const markerBorder =
      theme === "dark" || mapStyle === "satellite" ? "#111214" : "#ffffff";

    // Draw non-selected routes first so selected route sits on top
    const ordered = [...routes].sort((a, b) =>
      a.route_id === selectedRouteId
        ? 1
        : b.route_id === selectedRouteId
          ? -1
          : 0,
    );

    ordered.forEach((route) => {
      const palette = ROUTE_PALETTE[(route.rank - 1) % ROUTE_PALETTE.length];
      const isSelected = route.route_id === selectedRouteId;

      const latLngs = route.geometry.map(([lat, lon]) => L.latLng(lat, lon));
      latLngs.forEach((ll) => allBounds.extend(ll));

      const poly = L.polyline(latLngs, {
        color: isSelected ? palette.stroke : palette.muted,
        weight: isSelected ? 5.5 : 3.5,
        opacity: isSelected ? 0.95 : 0.65,
        dashArray: isSelected ? undefined : "6 6",
      });

      poly.on("click", () => onSelectRoute(route.route_id));
      poly.bindTooltip(
        `<div class="text-xs font-medium">${route.name}<br/>${formatDistance(
          route.distance_miles,
          units.distance,
        )} • ${Math.round(route.duration_minutes)} min</div>`,
        { sticky: true },
      );
      poly.addTo(routeGroup);

      // Draw checkpoints for the selected route
      if (isSelected) {
        route.checkpoints.forEach((cp) => {
          const color = RISK_COLORS[cp.risk.score]?.hex ?? "#10b981";
          const marker = L.circleMarker([cp.lat, cp.lon], {
            radius: cp.risk.score >= 3 ? 7 : 5.5,
            color: markerBorder,
            weight: 1.5,
            fillColor: color,
            fillOpacity: 0.95,
          });

          const mutedText = theme === "dark" ? "#94a3b8" : "#64748b";
          const popupHtml = `
            <div style="min-width:215px;font-size:12px;line-height:1.45;">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
                <strong>${formatDistance(cp.distance_miles, units.distance)}</strong>
                <span style="padding:1px 7px;border-radius:999px;font-weight:600;font-size:11px;background:${color}22;color:${color};border:1px solid ${color}55;">
                  ${cp.risk.label}
                </span>
              </div>
              <div style="color:${mutedText};margin-bottom:6px;">ETA: ${formatEta(cp.eta)}</div>
              <div style="display:grid;grid-template-columns:1fr 1fr;gap:4px;font-family:monospace;font-size:11px;">
                <div>Wind: <b>${formatWind(cp.weather.wind_mph, units.wind)}</b></div>
                <div>Rain: <b>${formatPrecip(cp.weather.rain_in_hr, units.precip)}</b></div>
                <div>Snow: <b>${formatPrecip(cp.weather.snow_in_hr, units.precip)}</b></div>
                <div>Temp: <b>${formatTemp(cp.weather.temperature_f, units.temp)}</b></div>
              </div>
              ${
                cp.risk.load_escalated
                  ? `<div style="margin-top:6px;padding:4px 6px;border-radius:6px;background:rgba(239,68,68,0.14);color:#ef4444;font-size:11px;">
                      ${cp.risk.reasons[cp.risk.reasons.length - 1]}
                     </div>`
                  : ""
              }
            </div>
          `;
          marker.bindPopup(popupHtml);
          marker.addTo(cpGroup);
        });
      }
    });

    // Origin & Destination pins
    if (origin) {
      L.circleMarker([origin.lat, origin.lon], {
        radius: 8,
        color: markerBorder,
        weight: 2,
        fillColor: "#10b981",
        fillOpacity: 1,
      })
        .bindTooltip(`Origin: ${origin.label}`, { direction: "top" })
        .addTo(cpGroup);
    }

    if (destination) {
      L.circleMarker([destination.lat, destination.lon], {
        radius: 8,
        color: markerBorder,
        weight: 2,
        fillColor: "#f43f5e",
        fillOpacity: 1,
      })
        .bindTooltip(`Destination: ${destination.label}`, { direction: "top" })
        .addTo(cpGroup);
    }

    const tripKey = `${origin?.lat},${origin?.lon}->${destination?.lat},${destination?.lon}`;
    if (allBounds.isValid() && tripKey !== lastTripKeyRef.current) {
      lastTripKeyRef.current = tripKey;
      map.fitBounds(allBounds, { padding: [44, 44], maxZoom: 10 });
    }
  }, [
    routes,
    selectedRouteId,
    origin,
    destination,
    onSelectRoute,
    theme,
    mapStyle,
    units,
  ]);

  // Update 0-48h heatmap layer smoothly without touching routes
  useEffect(() => {
    heatmapLayerRef.current?.setData(
      heatmap,
      forecastHour,
      heatmapMetric,
      showHeatmap,
    );
  }, [heatmap, forecastHour, heatmapMetric, showHeatmap]);

  // Live global Rain/Snow Radar overlay via free RainViewer API (no API key)
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (!showRadar) {
      if (radarLayerRef.current) {
        map.removeLayer(radarLayerRef.current);
        radarLayerRef.current = null;
      }
      return;
    }

    let cancelled = false;
    fetch("https://api.rainviewer.com/public/weather-maps.json")
      .then((res) => res.json())
      .then((data) => {
        if (cancelled || !mapRef.current) return;
        const past = data?.radar?.past;
        const latest = Array.isArray(past) && past.length ? past[past.length - 1] : null;
        if (!data?.host || !latest?.path) return;

        if (radarLayerRef.current) {
          mapRef.current.removeLayer(radarLayerRef.current);
        }
        // Color scheme 2 (Universal Blue) with smooth=1 & snow=1 highlights live snow + rain
        const radarUrl = `${data.host}${latest.path}/256/{z}/{x}/{y}/2/1_1.png`;
        const radar = L.tileLayer(radarUrl, {
          opacity: 0.52,
          zIndex: 250,
          maxNativeZoom: 7,
          maxZoom: 19,
        });
        radar.addTo(mapRef.current);
        radarLayerRef.current = radar;
      })
      .catch(() => {
        // Ignore transient radar fetch failures
      });

    return () => {
      cancelled = true;
    };
  }, [showRadar]);

  return (
    <div
      className={`relative h-[420px] sm:h-[480px] lg:h-full w-full overflow-hidden rounded-2xl border border-neutral-200 bg-neutral-100 shadow-sm dark:border-neutral-800/90 dark:bg-[#141518] ${
        theme === "dark" && mapStyle === "streets" ? "dark-osm-streets" : ""
      }`}
    >
      <div
        ref={mapContainerRef}
        className="h-[420px] sm:h-[480px] lg:h-full w-full"
      />

      {/* Top-left floating Map Style + Heatmap controls */}
      <div className="pointer-events-auto absolute left-3 top-3 z-[400] flex flex-wrap items-center gap-2">
        <div className="flex items-center rounded-xl border border-neutral-200 bg-white/95 p-0.5 shadow-md backdrop-blur-md dark:border-neutral-700/80 dark:bg-[#1a1b1f]/90">
          <button
            type="button"
            onClick={() => setMapStyle("streets")}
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
            onClick={() => setMapStyle("satellite")}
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
          onClick={() => setShowHeatmap((v) => !v)}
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
          onClick={() => setShowRadar((v) => !v)}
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

      {/* Bottom-left Risk Legend */}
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
    </div>
  );
}
