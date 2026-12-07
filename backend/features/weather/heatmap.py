"""0-48h corridor weather heatmap timeline builder."""

from datetime import datetime, timedelta

from features.risk_engine.rules import assess_checkpoint_risk
from features.weather.forecast_client import fetch_hourly_forecasts
from features.weather.interpolator import sample_weather_at_time


def build_heatmap_timeline(
    corridor_points: list[tuple[float, float]],
    departure_utc: datetime,
    load_weight_lbs: float,
    hours: int = 48,
) -> dict:
    """Build a 0..48h weather heatmap payload along the trip corridor."""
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
            values.append(
                [wx.wind_mph, wx.rain_in_hr, wx.snow_in_hr, risk.score, wx.wind_dir_deg, depth_in]
            )
        frames.append({"hour_offset": h, "timestamp": ts.isoformat(), "values": values})

    return {"points": [[lat, lon] for lat, lon in corridor_points], "frames": frames}
