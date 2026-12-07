import { RISK_COLORS } from "@/lib/risk";
import {
  formatDistance,
  formatPrecip,
  formatTemp,
  formatWind,
  type UnitPreferences,
} from "@/lib/units";
import { formatEta } from "@/lib/utils";
import type { Checkpoint, RouteOption } from "@/types/trip";

export function buildRouteTooltipHtml(route: RouteOption, units: UnitPreferences): string {
  return `<div class="text-xs font-medium">${route.name}<br/>${formatDistance(
    route.distance_miles,
    units.distance
  )} • ${Math.round(route.duration_minutes)} min</div>`;
}

export function buildCheckpointPopupHtml(
  cp: Checkpoint,
  theme: "light" | "dark",
  units: UnitPreferences
): string {
  const color = RISK_COLORS[cp.risk.score]?.hex ?? "#10b981";
  const mutedText = theme === "dark" ? "#94a3b8" : "#64748b";

  return `
    <div style="min-width:215px;font-size:12px;line-height:1.45;">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;gap:8px;">
        <strong>${cp.location_name ? `${cp.location_name} (${formatDistance(cp.distance_miles, units.distance)})` : formatDistance(cp.distance_miles, units.distance)}</strong>
        <span style="padding:1px 7px;border-radius:999px;font-weight:600;font-size:11px;background:${color}22;color:${color};border:1px solid ${color}55;white-space:nowrap;">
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
}
