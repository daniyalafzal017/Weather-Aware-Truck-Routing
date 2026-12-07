"""HTTP client for OSRM driving route queries."""

import httpx

OSRM_BASE = "https://router.project-osrm.org/route/v1/driving"
USER_AGENT = "WeatherAwareTruckRouting/1.0"


def fetch_osrm_raw(waypoints: list[tuple[float, float]], alternatives: int = 3) -> list[dict]:
    """Query OSRM for driving routes between waypoints."""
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
