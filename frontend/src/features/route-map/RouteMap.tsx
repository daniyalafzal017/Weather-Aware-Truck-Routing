import { useEffect, useRef, useState } from "react";
import L from "leaflet";
import { CorridorHeatmapLayer } from "./CorridorHeatmapLayer";
import { MapControls } from "./MapControls";
import { TILE_URLS, type MapStyle } from "./mapConfig";
import { buildCheckpointPopupHtml, buildRouteTooltipHtml } from "./popupBuilder";
import { RISK_COLORS, ROUTE_PALETTE } from "@/lib/risk";
import type { UnitPreferences } from "@/lib/units";
import type { GeoLocation, HeatmapData, HeatmapMetric, RouteOption } from "@/types/trip";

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

  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [39.8283, -98.5795],
      zoom: 4,
      zoomControl: false,
      attributionControl: false,
      preferCanvas: true,
    });
    L.control.zoom({ position: "topright" }).addTo(map);

    const initialUrl = theme === "dark" ? TILE_URLS.dark : TILE_URLS.light;
    tileLayerRef.current = L.tileLayer(initialUrl, { maxZoom: 19 }).addTo(map);
    heatmapLayerRef.current = new CorridorHeatmapLayer().addTo(map);
    routeLayerRef.current = L.layerGroup().addTo(map);
    checkpointLayerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    const resizeTimer = window.setTimeout(() => map.invalidateSize(), 150);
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

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (tileLayerRef.current) map.removeLayer(tileLayerRef.current);

    const url =
      mapStyle === "satellite"
        ? TILE_URLS.satellite
        : theme === "dark"
          ? TILE_URLS.dark
          : TILE_URLS.light;
    const fallbackUrl = theme === "dark" ? TILE_URLS.fallbackDark : TILE_URLS.fallbackLight;

    const nextLayer = L.tileLayer(url, { maxZoom: 19 });
    nextLayer.on("tileerror", () => {
      if (url !== fallbackUrl) {
        nextLayer.setUrl(fallbackUrl);
      }
    });
    nextLayer.addTo(map);
    nextLayer.bringToBack();
    tileLayerRef.current = nextLayer;
  }, [theme, mapStyle]);

  useEffect(() => {
    const map = mapRef.current;
    const routeGroup = routeLayerRef.current;
    const cpGroup = checkpointLayerRef.current;
    if (!map || !routeGroup || !cpGroup) return;

    routeGroup.clearLayers();
    cpGroup.clearLayers();
    if (!routes.length) return;

    const allBounds = L.latLngBounds([]);
    const markerBorder = theme === "dark" || mapStyle === "satellite" ? "#111214" : "#ffffff";
    const ordered = [...routes].sort((a, b) =>
      a.route_id === selectedRouteId ? 1 : b.route_id === selectedRouteId ? -1 : 0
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
      poly.bindTooltip(buildRouteTooltipHtml(route, units), { sticky: true });
      poly.addTo(routeGroup);

      if (isSelected) {
        route.checkpoints.forEach((cp) => {
          const color = RISK_COLORS[cp.risk.score]?.hex ?? "#10b981";
          L.circleMarker([cp.lat, cp.lon], {
            radius: cp.risk.score >= 3 ? 7 : 5.5,
            color: markerBorder,
            weight: 1.5,
            fillColor: color,
            fillOpacity: 0.95,
          })
            .bindPopup(buildCheckpointPopupHtml(cp, theme, units))
            .addTo(cpGroup);
        });
      }
    });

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
  }, [routes, selectedRouteId, origin, destination, onSelectRoute, theme, mapStyle, units]);

  useEffect(() => {
    heatmapLayerRef.current?.setData(heatmap, forecastHour, heatmapMetric, showHeatmap);
  }, [heatmap, forecastHour, heatmapMetric, showHeatmap]);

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
        if (radarLayerRef.current) mapRef.current.removeLayer(radarLayerRef.current);

        radarLayerRef.current = L.tileLayer(
          `${data.host}${latest.path}/256/{z}/{x}/{y}/2/1_1.png`,
          { opacity: 0.52, zIndex: 250, maxNativeZoom: 7, maxZoom: 19 }
        ).addTo(mapRef.current);
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [showRadar]);

  return (
    <div className="relative h-[420px] sm:h-[480px] lg:h-full w-full overflow-hidden rounded-2xl border border-neutral-200 bg-neutral-100 shadow-sm dark:border-neutral-800/90 dark:bg-[#141518]">
      <div ref={mapContainerRef} className="h-[420px] sm:h-[480px] lg:h-full w-full" />
      <MapControls
        mapStyle={mapStyle}
        showHeatmap={showHeatmap}
        showRadar={showRadar}
        onChangeMapStyle={setMapStyle}
        onToggleHeatmap={() => setShowHeatmap((v) => !v)}
        onToggleRadar={() => setShowRadar((v) => !v)}
      />
    </div>
  );
}
