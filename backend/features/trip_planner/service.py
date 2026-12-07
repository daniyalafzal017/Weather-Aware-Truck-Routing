"""Orchestrator service combining routing, checkpoint sampling, weather, risk, and heatmap."""

from datetime import datetime, timedelta

from core.geo import build_corridor_grid, sample_route_checkpoints
from features.geocoding.service import resolve_location, reverse_geocode_batch
from features.risk_engine.recommender import rank_routes, summarize_route_risk
from features.risk_engine.rules import assess_checkpoint_risk
from features.routing.service import fetch_three_routes
from features.weather.service import (
    build_heatmap_timeline,
    fetch_hourly_forecasts,
    fetch_live_conditions,
    sample_weather_at_time,
)


def analyze_trip(
    origin_input: str | dict,
    destination_input: str | dict,
    departure_utc: datetime,
    load_weight_lbs: float,
    sample_interval_miles: int = 25,
) -> dict:
    """Run full weather-aware truck routing analysis."""
    origin = resolve_location(origin_input)
    destination = resolve_location(destination_input)

    route_options = fetch_three_routes(
        (origin.lat, origin.lon),
        (destination.lat, destination.lon),
    )

    # Sample checkpoints along each route
    route_checkpoints_raw = []
    all_checkpoint_coords: list[tuple[float, float]] = []
    route_offsets: list[tuple[int, int]] = []

    for route in route_options:
        cps, computed_miles = sample_route_checkpoints(
            route.lat_lon_coords,
            route.duration_seconds,
            float(sample_interval_miles),
        )
        start_idx = len(all_checkpoint_coords)
        for cp in cps:
            all_checkpoint_coords.append((cp.lat, cp.lon))
        end_idx = len(all_checkpoint_coords)
        route_offsets.append((start_idx, end_idx))
        route_checkpoints_raw.append((route, cps, computed_miles or route.distance_miles))

    # Batch-fetch weather for all checkpoints across all 3 routes
    checkpoint_forecasts = fetch_hourly_forecasts(all_checkpoint_coords)

    analyzed_routes: list[dict] = []
    for (route, cps, total_miles), (start_idx, end_idx) in zip(route_checkpoints_raw, route_offsets):
        route_forecasts = checkpoint_forecasts[start_idx:end_idx]
        enriched_checkpoints: list[dict] = []

        for cp, fc in zip(cps, route_forecasts):
            eta_utc = departure_utc + timedelta(seconds=cp.eta_offset_seconds)
            wx = sample_weather_at_time(fc, eta_utc)
            risk = assess_checkpoint_risk(wx, load_weight_lbs)

            enriched_checkpoints.append(
                {
                    "index": cp.index,
                    "lat": cp.lat,
                    "lon": cp.lon,
                    "distance_miles": cp.distance_miles,
                    "eta": eta_utc.isoformat(),
                    "eta_offset_minutes": round(cp.eta_offset_seconds / 60.0, 1),
                    "weather": {
                        "wind_mph": wx.wind_mph,
                        "rain_in_hr": wx.rain_in_hr,
                        "snow_in_hr": wx.snow_in_hr,
                        "temperature_f": wx.temperature_f,
                    },
                    "risk": {
                        "score": risk.score,
                        "label": risk.label,
                        "wind_risk": risk.wind_risk,
                        "rain_risk": risk.rain_risk,
                        "snow_risk": risk.snow_risk,
                        "load_escalated": risk.load_escalated,
                        "reasons": risk.reasons,
                    },
                }
            )

        summary = summarize_route_risk(enriched_checkpoints, route.distance_miles)
        arrival_utc = departure_utc + timedelta(seconds=route.duration_seconds)

        analyzed_routes.append(
            {
                "route_id": route.route_id,
                "name": route.name,
                "distance_miles": route.distance_miles,
                "duration_minutes": route.duration_minutes,
                "estimated_arrival": arrival_utc.isoformat(),
                "geometry": route.display_coords,
                "checkpoints": enriched_checkpoints,
                "risk_summary": {
                    "no_travel_miles": summary.no_travel_miles,
                    "severe_miles": summary.severe_miles,
                    "high_miles": summary.high_miles,
                    "moderate_miles": summary.moderate_miles,
                    "low_miles": summary.low_miles,
                    "average_risk": summary.average_risk,
                    "max_risk_level": summary.max_risk_level,
                    "max_risk_label": summary.max_risk_label,
                },
            }
        )

    ranked_routes = rank_routes(analyzed_routes)

    # Build 0-48h corridor weather heatmap
    corridor_points = build_corridor_grid([r.lat_lon_coords for r in route_options], max_points=36)
    heatmap = build_heatmap_timeline(
        corridor_points=corridor_points,
        departure_utc=departure_utc,
        load_weight_lbs=load_weight_lbs,
        hours=48,
    )

    recommended = next((r for r in ranked_routes if r.get("is_recommended")), ranked_routes[0])

    # Populate human-readable stop names for checkpoints on all routes (cached & parallel)
    for route in ranked_routes:
        cps = route.get("checkpoints", [])
        if cps:
            names = reverse_geocode_batch([(cp["lat"], cp["lon"]) for cp in cps])
            for cp, name in zip(cps, names):
                cp["location_name"] = name

    # Fetch live current weather conditions at Origin, Route Midpoint, and Destination
    rec_coords = recommended.get("geometry") or []
    mid_lat, mid_lon = (
        rec_coords[len(rec_coords) // 2]
        if rec_coords
        else ((origin.lat + destination.lat) / 2.0, (origin.lon + destination.lon) / 2.0)
    )
    live_weather = fetch_live_conditions(
        [
            (f"Origin: {origin.label}", origin.lat, origin.lon),
            ("Route Midpoint", float(mid_lat), float(mid_lon)),
            (f"Destination: {destination.label}", destination.lat, destination.lon),
        ]
    )

    return {
        "trip": {
            "origin": origin.to_dict(),
            "destination": destination.to_dict(),
            "departure_time": departure_utc.isoformat(),
            "load_weight_lbs": load_weight_lbs,
            "sample_interval_miles": sample_interval_miles,
        },
        "recommended_route_id": recommended["route_id"],
        "routes": ranked_routes,
        "heatmap": heatmap,
        "live_weather": live_weather,
    }
