export interface UnitPreferences {
  temp: "F" | "C";
  distance: "mi" | "km";
  wind: "mph" | "kmh";
  precip: "in" | "mm";
}

export const DEFAULT_UNITS: UnitPreferences = {
  temp: "F",
  distance: "mi",
  wind: "mph",
  precip: "in",
};

export function loadUnits(): UnitPreferences {
  try {
    const raw = localStorage.getItem("routeshield-units");
    if (!raw) return DEFAULT_UNITS;
    const parsed = JSON.parse(raw);
    return {
      temp: parsed.temp === "C" ? "C" : "F",
      distance: parsed.distance === "km" ? "km" : "mi",
      wind: parsed.wind === "kmh" ? "kmh" : "mph",
      precip: parsed.precip === "mm" ? "mm" : "in",
    };
  } catch {
    return DEFAULT_UNITS;
  }
}

export function formatTemp(tempF: number | null | undefined, unit: "F" | "C"): string {
  if (tempF === null || tempF === undefined) return "—";
  if (unit === "C") {
    return `${(((tempF - 32) * 5) / 9).toFixed(1)}°C`;
  }
  return `${tempF.toFixed(1)}°F`;
}

export function convertDistance(miles: number, unit: "mi" | "km"): number {
  return unit === "km" ? Number((miles * 1.60934).toFixed(1)) : Number(miles.toFixed(1));
}

export function formatDistance(miles: number, unit: "mi" | "km"): string {
  return `${convertDistance(miles, unit)} ${unit}`;
}

export function convertWind(mph: number, unit: "mph" | "kmh"): number {
  return unit === "kmh" ? Number((mph * 1.60934).toFixed(1)) : Number(mph.toFixed(1));
}

export function formatWind(mph: number, unit: "mph" | "kmh"): string {
  const label = unit === "kmh" ? "km/h" : "mph";
  return `${convertWind(mph, unit)} ${label}`;
}

export function convertPrecip(inHr: number, unit: "in" | "mm"): number {
  return unit === "mm" ? Number((inHr * 25.4).toFixed(1)) : Number(inHr.toFixed(2));
}

export function formatPrecip(inHr: number, unit: "in" | "mm"): string {
  return `${convertPrecip(inHr, unit)} ${unit === "mm" ? "mm/hr" : "in/hr"}`;
}
