"""Reusable geographic and polyline sampling utilities."""

import math
from dataclasses import dataclass

EARTH_RADIUS_MILES = 3958.7613
METERS_PER_MILE = 1609.344


@dataclass(frozen=True)
class CheckpointCoord:
    index: int
    lat: float
    lon: float
    distance_miles: float
    eta_offset_seconds: float


def haversine_miles(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    """Return great-circle distance in statute miles between two WGS84 points."""
    phi1, phi2 = math.radians(lat1), math.radians(lat2)
    d_phi = math.radians(lat2 - lat1)
    d_lambda = math.radians(lon2 - lon1)
    a = math.sin(d_phi / 2) ** 2 + math.cos(phi1) * math.cos(phi2) * math.sin(d_lambda / 2) ** 2
    return 2 * EARTH_RADIUS_MILES * math.atan2(math.sqrt(a), math.sqrt(1 - a))


def sample_route_checkpoints(
    lat_lon_coords: list[tuple[float, float]],
    total_duration_seconds: float,
    interval_miles: float,
) -> tuple[list[CheckpointCoord], float]:
    """
    Sample checkpoints every `interval_miles` along a route polyline.

    Returns (checkpoints, total_distance_miles).
    Each checkpoint has linearly interpolated lat, lon, distance_miles, and eta_offset_seconds.
    """
    if not lat_lon_coords:
        return [], 0.0

    if len(lat_lon_coords) == 1:
        lat, lon = lat_lon_coords[0]
        return [CheckpointCoord(0, lat, lon, 0.0, 0.0)], 0.0

    # Precompute cumulative distances along polyline
    cum_miles: list[float] = [0.0]
    for i in range(1, len(lat_lon_coords)):
        d = haversine_miles(
            lat_lon_coords[i - 1][0],
            lat_lon_coords[i - 1][1],
            lat_lon_coords[i][0],
            lat_lon_coords[i][1],
        )
        cum_miles.append(cum_miles[-1] + d)

    total_miles = cum_miles[-1]
    if total_miles <= 0:
        lat, lon = lat_lon_coords[0]
        return [CheckpointCoord(0, lat, lon, 0.0, 0.0)], 0.0

    # Build target distances: 0, interval, 2*interval, ..., and total_miles
    targets: list[float] = [0.0]
    current = float(interval_miles)
    while current < total_miles - 0.5:
        targets.append(current)
        current += interval_miles
    targets.append(total_miles)

    checkpoints: list[CheckpointCoord] = []
    seg_idx = 0
    num_segs = len(lat_lon_coords) - 1

    for idx, target_mile in enumerate(targets):
        while seg_idx < num_segs - 1 and cum_miles[seg_idx + 1] < target_mile:
            seg_idx += 1

        seg_start_mile = cum_miles[seg_idx]
        seg_end_mile = cum_miles[seg_idx + 1]
        seg_len = seg_end_mile - seg_start_mile

        t = 0.0 if seg_len <= 1e-9 else max(0.0, min(1.0, (target_mile - seg_start_mile) / seg_len))
        lat1, lon1 = lat_lon_coords[seg_idx]
        lat2, lon2 = lat_lon_coords[seg_idx + 1]

        lat = lat1 + t * (lat2 - lat1)
        lon = lon1 + t * (lon2 - lon1)
        eta_offset = (target_mile / total_miles) * total_duration_seconds

        checkpoints.append(
            CheckpointCoord(
                index=idx,
                lat=round(lat, 5),
                lon=round(lon, 5),
                distance_miles=round(target_mile, 2),
                eta_offset_seconds=round(eta_offset, 1),
            )
        )

    return checkpoints, round(total_miles, 2)


def build_corridor_grid(
    routes_lat_lon: list[list[tuple[float, float]]],
    max_points: int = 36,
) -> list[tuple[float, float]]:
    """
    Build a deduplicated set of coordinates covering the 3-route corridor
    for fast batched weather heatmap sampling.
    """
    seen_buckets: set[tuple[int, int]] = set()
    points: list[tuple[float, float]] = []

    def _add_point(lat: float, lon: float) -> None:
        # Bucket to ~0.30 deg (~20 miles) to avoid redundant API calls
        bucket = (round(lat / 0.30), round(lon / 0.30))
        if bucket not in seen_buckets and len(points) < max_points:
            seen_buckets.add(bucket)
            points.append((round(lat, 4), round(lon, 4)))

    # First pass: sample along each route
    for coords in routes_lat_lon:
        if not coords:
            continue
        step = max(1, len(coords) // 10)
        for i in range(0, len(coords), step):
            _add_point(coords[i][0], coords[i][1])
        _add_point(coords[-1][0], coords[-1][1])

    # Second pass: add slight lateral corridor padding around route points
    base_points = list(points)
    for lat, lon in base_points:
        if len(points) >= max_points:
            break
        for d_lat, d_lon in ((0.32, 0.0), (-0.32, 0.0), (0.0, 0.32), (0.0, -0.32)):
            _add_point(lat + d_lat, lon + d_lon)
            if len(points) >= max_points:
                break

    return points
