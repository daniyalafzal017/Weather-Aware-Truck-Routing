"""Geocoding and location autocomplete using Photon with Nominatim fallback."""

from concurrent.futures import ThreadPoolExecutor
import re
from dataclasses import asdict, dataclass

import httpx
from django.core.cache import cache

PHOTON_URL = "https://photon.komoot.io/api/"
PHOTON_REVERSE_URL = "https://photon.komoot.io/reverse"
NOMINATIM_URL = "https://nominatim.openstreetmap.org/search"
USER_AGENT = "WeatherAwareTruckRouting/1.0"

COORD_RE = re.compile(r"^\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*$")


@dataclass(frozen=True)
class GeoLocation:
    label: str
    lat: float
    lon: float

    def to_dict(self) -> dict:
        return asdict(self)


def _format_photon_label(props: dict) -> str:
    parts = [
        props.get("name"),
        props.get("city") or props.get("town") or props.get("village"),
        props.get("state"),
        props.get("country"),
    ]
    deduped: list[str] = []
    for p in parts:
        if p and p not in deduped:
            deduped.append(p)
    return ", ".join(deduped) or "Unknown location"


def search_locations(query: str, limit: int = 5) -> list[dict]:
    """Return autocomplete suggestions for a place query."""
    clean = query.strip()
    if len(clean) < 2:
        return []

    coord_match = COORD_RE.match(clean)
    if coord_match:
        lat, lon = float(coord_match.group(1)), float(coord_match.group(2))
        if -90 <= lat <= 90 and -180 <= lon <= 180:
            return [GeoLocation(label=f"{lat:.4f}, {lon:.4f}", lat=lat, lon=lon).to_dict()]

    cache_key = f"geocode:search:{clean.lower()}:{limit}"
    cached = cache.get(cache_key)
    if cached is not None:
        return cached

    results: list[GeoLocation] = []
    try:
        with httpx.Client(timeout=8.0, headers={"User-Agent": USER_AGENT}) as client:
            resp = client.get(PHOTON_URL, params={"q": clean, "limit": limit, "lang": "en"})
            resp.raise_for_status()
            data = resp.json()
            for feat in data.get("features", []):
                coords = feat.get("geometry", {}).get("coordinates", [])
                if len(coords) >= 2:
                    results.append(
                        GeoLocation(
                            label=_format_photon_label(feat.get("properties", {})),
                            lat=round(float(coords[1]), 5),
                            lon=round(float(coords[0]), 5),
                        )
                    )
    except Exception:
        results = []

    if not results:
        try:
            with httpx.Client(timeout=8.0, headers={"User-Agent": USER_AGENT}) as client:
                resp = client.get(
                    NOMINATIM_URL,
                    params={"q": clean, "format": "json", "limit": limit},
                )
                resp.raise_for_status()
                for item in resp.json():
                    results.append(
                        GeoLocation(
                            label=item.get("display_name", clean),
                            lat=round(float(item["lat"]), 5),
                            lon=round(float(item["lon"]), 5),
                        )
                    )
        except Exception:
            results = []

    payload = [r.to_dict() for r in results]
    if payload:
        cache.set(cache_key, payload, timeout=3600)
    return payload


def resolve_location(value: str | dict) -> GeoLocation:
    """Resolve either a `{label, lat, lon}` dict or a text query into a GeoLocation."""
    if isinstance(value, dict) and "lat" in value and "lon" in value:
        return GeoLocation(
            label=str(value.get("label") or f"{value['lat']}, {value['lon']}"),
            lat=float(value["lat"]),
            lon=float(value["lon"]),
        )

    query = str(value).strip()
    matches = search_locations(query, limit=1)
    if not matches:
        raise ValueError(f"Could not geocode location: '{query}'")
    top = matches[0]
    return GeoLocation(label=top["label"], lat=top["lat"], lon=top["lon"])


def reverse_geocode_point(lat: float, lon: float) -> str:
    """Return a concise city/state/road name for a coordinate, cached by ~0.1 deg."""
    cache_key = f"geocode:rev:{lat:.1f},{lon:.1f}"
    cached = cache.get(cache_key)
    if cached is not None:
        return cached

    label = f"{lat:.2f}, {lon:.2f}"
    try:
        with httpx.Client(timeout=3.5, headers={"User-Agent": USER_AGENT}) as client:
            resp = client.get(PHOTON_REVERSE_URL, params={"lat": lat, "lon": lon, "lang": "en"})
            resp.raise_for_status()
            feats = resp.json().get("features", [])
            if feats:
                props = feats[0].get("properties", {})
                city = props.get("city") or props.get("town") or props.get("village") or props.get("county")
                state = props.get("state")
                name = props.get("name")
                parts = [p for p in (city or name, state) if p]
                if parts:
                    label = ", ".join(dict.fromkeys(parts))
    except Exception:
        pass

    cache.set(cache_key, label, timeout=86400)
    return label


def reverse_geocode_batch(coords: list[tuple[float, float]]) -> list[str]:
    """Resolve human-readable stop names for a list of (lat, lon) points in parallel."""
    if not coords:
        return []
    with ThreadPoolExecutor(max_workers=8) as pool:
        return list(pool.map(lambda c: reverse_geocode_point(c[0], c[1]), coords))
