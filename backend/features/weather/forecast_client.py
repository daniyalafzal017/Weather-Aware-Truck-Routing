"""Batched hourly forecast client using Open-Meteo."""

from datetime import datetime, timezone

import httpx
from django.core.cache import cache

from features.weather.constants import BATCH_SIZE, CM_TO_INCHES, METERS_TO_INCHES, OPEN_METEO_URL


def _parse_iso_utc(ts: str) -> datetime:
    dt = datetime.fromisoformat(ts.replace("Z", "+00:00"))
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(timezone.utc)


def fetch_hourly_forecasts(coords: list[tuple[float, float]], forecast_days: int = 5) -> list[dict]:
    """
    Fetch hourly wind (mph), wind direction (deg), rain (in/hr), snowfall (in/hr),
    snow depth (in), and temperature (F) in batched Open-Meteo calls.
    """
    if not coords:
        return []

    results: list[dict | None] = [None] * len(coords)
    uncached_indices: list[int] = []

    for idx, (lat, lon) in enumerate(coords):
        key = f"wx:v1:{lat:.2f},{lon:.2f}:{forecast_days}"
        cached = cache.get(key)
        if cached is not None:
            results[idx] = cached
        else:
            uncached_indices.append(idx)

    if uncached_indices:
        with httpx.Client(timeout=20.0) as client:
            for start in range(0, len(uncached_indices), BATCH_SIZE):
                batch_idx = uncached_indices[start : start + BATCH_SIZE]
                lats = ",".join(f"{coords[i][0]:.4f}" for i in batch_idx)
                lons = ",".join(f"{coords[i][1]:.4f}" for i in batch_idx)
                resp = client.get(
                    OPEN_METEO_URL,
                    params={
                        "latitude": lats,
                        "longitude": lons,
                        "hourly": "wind_speed_10m,wind_direction_10m,rain,snowfall,snow_depth,temperature_2m",
                        "wind_speed_unit": "mph",
                        "precipitation_unit": "inch",
                        "temperature_unit": "fahrenheit",
                        "forecast_days": forecast_days,
                        "timezone": "UTC",
                    },
                )
                resp.raise_for_status()
                payload = resp.json()
                items = payload if isinstance(payload, list) else [payload]

                for local_i, orig_i in enumerate(batch_idx):
                    hourly = items[local_i].get("hourly", {}) if local_i < len(items) else {}
                    normalized = {
                        "times": [_parse_iso_utc(t) for t in hourly.get("time", [])],
                        "wind_mph": [float(v or 0.0) for v in hourly.get("wind_speed_10m", [])],
                        "wind_dir_deg": [float(v or 0.0) for v in hourly.get("wind_direction_10m", [])],
                        "rain_in_hr": [float(v or 0.0) for v in hourly.get("rain", [])],
                        "snow_in_hr": [
                            round(float(v or 0.0) * CM_TO_INCHES, 3) for v in hourly.get("snowfall", [])
                        ],
                        "snow_depth_in": [
                            round(float(v or 0.0) * METERS_TO_INCHES, 2)
                            for v in hourly.get("snow_depth", [])
                        ],
                        "temp_f": [
                            float(v) if v is not None else None for v in hourly.get("temperature_2m", [])
                        ],
                    }
                    lat, lon = coords[orig_i]
                    cache.set(f"wx:v1:{lat:.2f},{lon:.2f}:{forecast_days}", normalized, timeout=600)
                    results[orig_i] = normalized

    return [
        r or {"times": [], "wind_mph": [], "rain_in_hr": [], "snow_in_hr": [], "temp_f": []}
        for r in results
    ]
