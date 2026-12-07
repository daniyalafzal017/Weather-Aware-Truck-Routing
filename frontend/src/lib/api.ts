import type { GeoLocation, TripAnalyzeRequest, TripAnalyzeResponse } from "@/types/trip";

const API_BASE = import.meta.env.VITE_API_BASE_URL || "";

export async function geocodeSearch(query: string, signal?: AbortSignal): Promise<GeoLocation[]> {
  if (query.trim().length < 2) return [];
  const res = await fetch(`${API_BASE}/api/geocode/?q=${encodeURIComponent(query)}`, { signal });
  if (!res.ok) return [];
  const data = await res.json();
  return data.results ?? [];
}

export async function analyzeTrip(
  payload: TripAnalyzeRequest,
  signal?: AbortSignal
): Promise<TripAnalyzeResponse> {
  const res = await fetch(`${API_BASE}/api/trips/analyze/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
    signal,
  });

  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || "Failed to analyze trip routes.");
  }
  return data as TripAnalyzeResponse;
}
