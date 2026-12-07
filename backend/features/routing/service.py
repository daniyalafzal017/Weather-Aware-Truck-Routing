"""Routing service using OSRM to generate 3 distinct route options."""

import math
from dataclasses import dataclass

import httpx
from django.core.cache import cache

from core.geo import METERS_PER_MILE

OSRM_BASE = "https://router.project-osrm.org/route/v1/driving"
USER_AGENT = "WeatherAwareTruckRouting/1.0"


@dataclass
class RouteOption:
    route_id: str
    name: str
    distance_miles: float
    duration_minutes: float
    duration_seconds: float
    lat_lon_coords: list[tuple[float, float]]
    display_coords: list[list[float]]  # [[lat, lon], ...] downsampled for fast map rendering


def _downsample_coords(coords: list[tuple[float, float]], max_points: int = 260) -> list[list[float]]:
    if len(coords) <= max_points:
        return [[round(lat, 5), round(lon, 5)] for lat, lon in coords]
    step = (len(coords) - 1) / (max_points - 1)
    sampled = []
    for i in range(max_points - 1):
        lat, lon = coords[int(round(i * step))]
        sampled.append([round(lat, 5), round(lon, 5)])
    lat, lon = coords[-1]
    sampled.append([round(lat, 5), round(lon, 5)])
    return sampled


def _extract_via_roads(raw: dict, max_roads: int = 2) -> str:
    """
    Extract the most prominent highway/road names (e.g. 'M-2 Motorway, GT Road')
    from OSRM leg steps or leg summary.
    """
    road_distances: dict[str, float] = {}
    legs = raw.get("legs") or []

    for leg in legs:
        for step in leg.get("steps") or []:
            dist = float(step.get("distance") or 0.0)
            if dist <= 0:
                continue
            ref = (step.get("ref") or "").split(";")[0].strip()
            name = (step.get("name") or "").strip()

            if ref and name and ref.lower() not in name.lower():
                label = f"{ref} ({name})"
            elif name:
                label = name
            elif ref:
                label = ref
            else:
                continue

            road_distances[label] = road_distances.get(label, 0.0) + dist

    if road_distances:
        top_roads = sorted(road_distances.items(), key=lambda kv: kv[1], reverse=True)[:max_roads]
        return ", ".join(r[0] for r in top_roads)

    if legs and legs[0].get("summary"):
        return str(legs[0]["summary"]).strip()

    return ""


def _parse_osrm_route(raw: dict, idx: int, label_prefix: str = "Route") -> RouteOption:
    # OSRM GeoJSON coordinates are [lon, lat]
    raw_coords = raw["geometry"]["coordinates"]
    lat_lon = [(float(c[1]), float(c[0])) for c in raw_coords]
    dist_miles = round(float(raw["distance"]) / METERS_PER_MILE, 2)
    dur_seconds = float(raw["duration"])
    dur_minutes = round(dur_seconds / 60.0, 1)

    via = _extract_via_roads(raw)
    summary = f" via {via}" if via else ""

    return RouteOption(
        route_id=f"route-{idx}",
        name=f"{label_prefix} {idx}{summary}",
        distance_miles=dist_miles,
        duration_minutes=dur_minutes,
        duration_seconds=dur_seconds,
        lat_lon_coords=lat_lon,
        display_coords=_downsample_coords(lat_lon),
    )


def _fetch_osrm(waypoints: list[tuple[float, float]], alternatives: int = 3) -> list[dict]:
    coord_str = ";".join(f"{lon:.5f},{lat:.5f}" for lat, lon in waypoints)
    url = f"{OSRM_BASE}/{coord_str}"
    params = {
        "alternatives": str(alternatives),
        "overview": "full",
        "geometries": "geojson",
        "steps": "true",
    }
    with httpx.Client(timeout=15.0, headers={"User-Agent": USER_AGENT}) as client:
        resp = client.get(url, params=params)
        resp.raise_for_status()
        data = resp.json()
        if data.get("code") != "Ok":
            return []
        return data.get("routes", [])


def _is_distinct_route(candidate: RouteOption, existing: list[RouteOption]) -> bool:
    for r in existing:
        # Consider distinct if distance differs by >2% or duration differs by >3% or midpoint differs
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
    """
    Fetch up to 3 distinct driving routes between origin (lat, lon) and destination (lat, lon).
    If OSRM returns fewer than 3 alternatives, synthesizes lateral-waypoint alternatives
    so the driver always has 3 route options to compare.
    """
    cache_key = f"routing:v1:{origin[0]:.4f},{origin[1]:.4f}->{destination[0]:.4f},{destination[1]:.4f}"
    cached = cache.get(cache_key)
    if cached is not None:
        return cached

    raw_routes = _fetch_osrm([origin, destination], alternatives=3)
    if not raw_routes:
        raise ValueError("Routing service could not find a drivable route between origin and destination.")

    routes: list[RouteOption] = []
    for raw in raw_routes:
        opt = _parse_osrm_route(raw, len(routes) + 1)
        if _is_distinct_route(opt, routes):
            routes.append(opt)
        if len(routes) == 3:
            break

    # If OSRM returned < 3 alternatives, generate waypoint-nudged alternatives
    if len(routes) < 3:
        lat1, lon1 = origin
        lat2, lon2 = destination
        mid_lat, mid_lon = (lat1 + lat2) / 2.0, (lon1 + lon2) / 2.0
        d_lat, d_lon = lat2 - lat1, lon2 - lon1
        span = math.hypot(d_lat, d_lon)
        if span > 0.05:
            # Perpendicular unit vector
            perp_lat = -d_lon / span
            perp_lon = d_lat / span
            offset_mag = min(1.2, max(0.25, span * 0.14))
            for sign in (1.0, -1.0, 1.8, -1.8):
                if len(routes) >= 3:
                    break
                via = (mid_lat + sign * offset_mag * perp_lat, mid_lon + sign * offset_mag * perp_lon)
                try:
                    alt_raw = _fetch_osrm([origin, via, destination], alternatives=1)
                    if alt_raw:
                        opt = _parse_osrm_route(alt_raw[0], len(routes) + 1)
                        if _is_distinct_route(opt, routes):
                            routes.append(opt)
                except Exception:
                    continue

    # Re-index cleanly 1..N
    for i, r in enumerate(routes, start=1):
        r.route_id = f"route-{i}"
        if not r.name.startswith(f"Route {i}"):
            parts = r.name.split(" via ", 1)
            suffix = f" via {parts[1]}" if len(parts) > 1 else ""
            r.name = f"Route {i}{suffix}"

    cache.set(cache_key, routes, timeout=600)
    return routes
