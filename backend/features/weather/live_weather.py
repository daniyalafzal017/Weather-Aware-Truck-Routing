"""Real-time current weather conditions fetcher for key route points."""

import httpx

from features.weather.constants import CM_TO_INCHES, OPEN_METEO_URL, WMO_CODE_LABELS


def fetch_live_conditions(locations: list[tuple[str, float, float]]) -> list[dict]:
    """Fetch real-time current weather conditions for Origin, Midpoint, and Destination."""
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
