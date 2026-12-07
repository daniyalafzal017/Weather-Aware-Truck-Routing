"""Public facade for the weather feature module."""

from features.weather.forecast_client import fetch_hourly_forecasts
from features.weather.heatmap import build_heatmap_timeline
from features.weather.interpolator import sample_weather_at_time
from features.weather.live_weather import fetch_live_conditions

__all__ = [
    "build_heatmap_timeline",
    "fetch_hourly_forecasts",
    "fetch_live_conditions",
    "sample_weather_at_time",
]
