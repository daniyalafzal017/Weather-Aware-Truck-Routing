"""Routing service generating 3 distinct driving route options via OSRM."""

import math
from dataclasses import dataclass

from django.core.cache import cache

from core.geo import METERS_PER_MILE
from features.routing.osrm_client import fetch_osrm_raw
from features.routing.road_names import downsample_coords, extract_via_roads

# Re-export for unit tests
_extract_via_roads = extract_via_roads


@dataclass
class RouteOption:
    route_id: str
    name: str
    distance_miles: float
    duration_minutes: float
    duration_seconds: float
    lat_lon_coords: list[tuple[float, float]]
    display_coords: list[list[float]]


def _parse_osrm_route(raw: dict, idx: int, label_prefix: str = "Route") -> RouteOption:
    raw_coords = raw["geometry"]["coordinates"]
    lat_lon = [(float(c[1]), float(c[0])) for c in raw_coords]
    dist_miles = round(float(raw["distance"]) / METERS_PER_MILE, 2)
    dur_seconds = float(raw["duration"])
    via = extract_via_roads(raw)
    summary = f" via {via}" if via else ""

    return RouteOption(
        route_id=f"route-{idx}",
        name=f"{label_prefix} {idx}{summary}",
        distance_miles=dist_miles,
        duration_minutes=round(dur_seconds / 60.0, 1),
        duration_seconds=dur_seconds,
        lat_lon_coords=lat_lon,
        display_coords=downsample_coords(lat_lon),
    )


def _is_distinct_route(candidate: RouteOption, existing: list[RouteOption]) -> bool:
    for r in existing:
        dist_diff = abs(candidate.distance_miles - r.distance_miles) / max(r.distance_miles, 1.0)
        if dist_diff < 0.015 and len(candidate.lat_lon_coords) > 2 and len(r.lat_lon_coords) > 2:
            m1 = candidate.lat_lon_coords[len(candidate.lat_lon_coords) // 2]
            m2 = r.lat_lon_coords[len(r.lat_lon_coords) // 2]
            if math.hypot(m1[0] - m2[0], m1[1] - m2[1]) < 0.08:
                return False
    return True


def fetch_three_routes(
    origin: tuple[float, float],
    destination: tuple[float, float],
) -> list[RouteOption]:
    """Fetch up to 3 distinct driving routes between origin and destination."""
    cache_key = f"routing:v1:{origin[0]:.4f},{origin[1]:.4f}->{destination[0]:.4f},{destination[1]:.4f}"
    cached = cache.get(cache_key)
    if cached is not None:
        return cached

    raw_routes = fetch_osrm_raw([origin, destination], alternatives=3)
    if not raw_routes:
        raise ValueError("Routing service could not find a drivable route between origin and destination.")

    routes: list[RouteOption] = []
    for raw in raw_routes:
        opt = _parse_osrm_route(raw, len(routes) + 1)
        if _is_distinct_route(opt, routes):
            routes.append(opt)
        if len(routes) == 3:
            break

    if len(routes) < 3:
        lat1, lon1 = origin
        lat2, lon2 = destination
        mid_lat, mid_lon = (lat1 + lat2) / 2.0, (lon1 + lon2) / 2.0
        d_lat, d_lon = lat2 - lat1, lon2 - lon1
        span = math.hypot(d_lat, d_lon)
        if span > 0.05:
            perp_lat, perp_lon = -d_lon / span, d_lat / span
            offset_mag = min(1.2, max(0.25, span * 0.14))
            for sign in (1.0, -1.0, 1.8, -1.8):
                if len(routes) >= 3:
                    break
                via = (mid_lat + sign * offset_mag * perp_lat, mid_lon + sign * offset_mag * perp_lon)
                try:
                    alt_raw = fetch_osrm_raw([origin, via, destination], alternatives=1)
                    if alt_raw:
                        opt = _parse_osrm_route(alt_raw[0], len(routes) + 1)
                        if _is_distinct_route(opt, routes):
                            routes.append(opt)
                except Exception:
                    continue

    for i, r in enumerate(routes, start=1):
        r.route_id = f"route-{i}"
        if not r.name.startswith(f"Route {i}"):
            parts = r.name.split(" via ", 1)
            r.name = f"Route {i}{f' via {parts[1]}' if len(parts) > 1 else ''}"

    cache.set(cache_key, routes, timeout=600)
    return routes
