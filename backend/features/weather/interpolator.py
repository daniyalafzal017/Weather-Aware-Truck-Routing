"""Linear temporal interpolation for hourly weather forecasts."""

from datetime import datetime

from features.risk_engine.rules import WeatherSample


def sample_weather_at_time(forecast: dict, target_utc: datetime) -> WeatherSample:
    """Linearly interpolate hourly forecast to the exact ETA timestamp."""
    times: list[datetime] = forecast.get("times", [])
    if not times:
        return WeatherSample(wind_mph=0.0, rain_in_hr=0.0, snow_in_hr=0.0, temperature_f=None)

    if target_utc <= times[0]:
        idx, t = 0, 0.0
    elif target_utc >= times[-1]:
        idx, t = len(times) - 1, 0.0
    else:
        hours_from_start = (target_utc - times[0]).total_seconds() / 3600.0
        idx = max(0, min(len(times) - 2, int(hours_from_start)))
        t = max(0.0, min(1.0, hours_from_start - idx))

    next_idx = min(idx + 1, len(times) - 1)

    def _lerp(arr: list[float]) -> float:
        if not arr:
            return 0.0
        return arr[idx] + t * (arr[next_idx] - arr[idx])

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
