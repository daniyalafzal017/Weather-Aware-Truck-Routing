"""Batched Open-Meteo weather fetching for checkpoints and 0-48h corridor heatmap."""

from datetime import datetime, timedelta, timezone

import httpx
from django.core.cache import cache

from features.risk_engine.rules import WeatherSample, assess_checkpoint_risk

OPEN_METEO_URL = "https://api.open-meteo.com/v1/forecast"
CM_TO_INCHES = 0.393701
BATCH_SIZE = 45

WMO_CODE_LABELS: dict[int, str] = {
    0: "Clear Sky",
    1: "Mainly Clear",
    2: "Partly Cloudy",
    3: "Overcast",
    45: "Fog",
    48: "Freezing Fog",
    51: "Light Drizzle",
    53: "Moderate Drizzle",
    55: "Dense Drizzle",
    61: "Light Rain",
    63: "Moderate Rain",
    65: "Heavy Rain",
    71: "Light Snow",
    73: "Moderate Snow",
    75: "Heavy Snow",
    80: "Rain Showers",
    81: "Heavy Showers",
    85: "Snow Showers",
    95: "Thunderstorm",
}


def fetch_live_conditions(locations: list[tuple[str, float, float]]) -> list[dict]:
    """
    Fetch real-time current weather conditions (now) for key route points
    (e.g., Origin, Midpoint, Destination) from Open-Meteo.
    """
    if not locations:
        return []

    lats = ",".join(f"{lat:.4f}" for _, lat, _ in locations)
    lons = ",".join(f"{lon:.4f}" for _, _, lon in locations)

    try:
        with httpx.Client(timeout=10.0) as client:
            resp = client.get(
                OPEN_METEO_URL,
                params={
                    "latitude": lats,
                    "longitude": lons,
                    "current": "temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m,wind_gusts_10m,rain,snowfall",
                    "wind_speed_unit": "mph",
                    "precipitation_unit": "inch",
                    "temperature_unit": "fahrenheit",
                    "timezone": "UTC",
                },
            )
            resp.raise_for_status()
            payload = resp.json()
            items = payload if isinstance(payload, list) else [payload]
    except Exception:
        return []

    reports: list[dict] = []
    for (name, lat, lon), item in zip(locations, items):
        cur = item.get("current", {})
        code = int(cur.get("weather_code") or 0)
        reports.append(
            {
                "location": name,
                "lat": round(lat, 4),
                "lon": round(lon, 4),
                "condition": WMO_CODE_LABELS.get(code, "Mixed Conditions"),
                "temperature_f": round(float(cur.get("temperature_2m") or 0.0), 1),
                "humidity_pct": int(cur.get("relative_humidity_2m") or 0),
                "wind_mph": round(float(cur.get("wind_speed_10m") or 0.0), 1),
                "wind_gusts_mph": round(float(cur.get("wind_gusts_10m") or 0.0), 1),
                "rain_in_hr": round(float(cur.get("rain") or 0.0), 2),
                "snow_in_hr": round(float(cur.get("snowfall") or 0.0) * CM_TO_INCHES, 2),
                "observed_at": cur.get("time", ""),
            }
        )
    return reports


def _parse_iso_utc(ts: str) -> datetime:
    # Open-Meteo returns e.g. "2026-12-07T08:00"
    dt = datetime.fromisoformat(ts.replace("Z", "+00:00"))
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(timezone.utc)


def fetch_hourly_forecasts(coords: list[tuple[float, float]], forecast_days: int = 5) -> list[dict]:
    """
    Fetch hourly wind (mph), rain (in/hr), snowfall (converted to in/hr), and temp (F)
    for a list of (lat, lon) coordinates in batched Open-Meteo calls.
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
                    times = [_parse_iso_utc(t) for t in hourly.get("time", [])]
                    winds = hourly.get("wind_speed_10m", [])
                    wind_dirs = hourly.get("wind_direction_10m", [])
                    rains = hourly.get("rain", [])
                    snows_cm = hourly.get("snowfall", [])
                    snow_depths_m = hourly.get("snow_depth", [])
                    temps = hourly.get("temperature_2m", [])

                    normalized = {
                        "times": times,
                        "wind_mph": [float(v or 0.0) for v in winds],
                        "wind_dir_deg": [float(v or 0.0) for v in wind_dirs],
                        "rain_in_hr": [float(v or 0.0) for v in rains],
                        # Open-Meteo snowfall is reported in cm/hr even with precipitation_unit=inch
                        "snow_in_hr": [round(float(v or 0.0) * CM_TO_INCHES, 3) for v in snows_cm],
                        # Open-Meteo snow_depth is in meters -> convert to inches (1m = 39.3701 in)
                        "snow_depth_in": [round(float(v or 0.0) * 39.3701, 2) for v in snow_depths_m],
                        "temp_f": [float(v) if v is not None else None for v in temps],
                    }
                    lat, lon = coords[orig_i]
                    cache.set(f"wx:v1:{lat:.2f},{lon:.2f}:{forecast_days}", normalized, timeout=600)
                    results[orig_i] = normalized

    return [r or {"times": [], "wind_mph": [], "rain_in_hr": [], "snow_in_hr": [], "temp_f": []} for r in results]


def sample_weather_at_time(forecast: dict, target_utc: datetime) -> WeatherSample:
    """Linearly interpolate hourly forecast to the exact ETA timestamp."""
    times: list[datetime] = forecast.get("times", [])
    if not times:
        return WeatherSample(wind_mph=0.0, rain_in_hr=0.0, snow_in_hr=0.0, temperature_f=None)

    if target_utc <= times[0]:
        idx = 0
        t = 0.0
    elif target_utc >= times[-1]:
        idx = len(times) - 1
        t = 0.0
    else:
        # Hourly grid: compute index directly
        hours_from_start = (target_utc - times[0]).total_seconds() / 3600.0
        idx = max(0, min(len(times) - 2, int(hours_from_start)))
        t = max(0.0, min(1.0, hours_from_start - idx))

    next_idx = min(idx + 1, len(times) - 1)

    def _lerp(arr: list[float]) -> float:
        if not arr:
            return 0.0
        v0 = arr[idx]
        v1 = arr[next_idx]
        return v0 + t * (v1 - v0)

    temps = forecast.get("temp_f", [])
    temp_val = None
    if temps and temps[idx] is not None:
        t0 = temps[idx]
        t1 = temps[next_idx] if temps[next_idx] is not None else t0
        temp_val = round(t0 + t * (t1 - t0), 1)

    return WeatherSample(
        wind_mph=round(_lerp(forecast["wind_mph"]), 1),
        rain_in_hr=round(_lerp(forecast["rain_in_hr"]), 2),
        snow_in_hr=round(_lerp(forecast["snow_in_hr"]), 2),
        temperature_f=temp_val,
        wind_dir_deg=round(_lerp(forecast.get("wind_dir_deg", [])), 1),
    )


def build_heatmap_timeline(
    corridor_points: list[tuple[float, float]],
    departure_utc: datetime,
    load_weight_lbs: float,
    hours: int = 48,
) -> dict:
    """
    Build a 0..48h weather heatmap payload along the trip corridor.
    Returns compact points and hourly frames for smooth client-side scrubbing.
    """
    forecasts = fetch_hourly_forecasts(corridor_points)
    frames: list[dict] = []

    for h in range(hours + 1):
        ts = departure_utc + timedelta(hours=h)
        values: list[list[float]] = []
        for fc in forecasts:
            wx = sample_weather_at_time(fc, ts)
            risk = assess_checkpoint_risk(wx, load_weight_lbs)
            depths = fc.get("snow_depth_in", [])
            depth_in = depths[min(h, len(depths) - 1)] if depths else 0.0
            # [wind_mph, rain_in_hr, snow_in_hr, risk_score, wind_dir_deg, snow_depth_in]
            values.append([wx.wind_mph, wx.rain_in_hr, wx.snow_in_hr, risk.score, wx.wind_dir_deg, depth_in])
        frames.append(
            {
                "hour_offset": h,
                "timestamp": ts.isoformat(),
                "values": values,
            }
        )

    return {
        "points": [[lat, lon] for lat, lon in corridor_points],
        "frames": frames,
    }
