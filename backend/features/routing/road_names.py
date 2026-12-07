"""Road-name extraction and polyline utilities for OSRM routes."""


def extract_via_roads(raw: dict, max_roads: int = 2) -> str:
    """Extract the most prominent highway/road names (e.g. 'M-2, GT Road') from OSRM steps."""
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


def downsample_coords(coords: list[tuple[float, float]], max_points: int = 260) -> list[list[float]]:
    """Downsample dense polyline coordinates for fast map rendering."""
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
