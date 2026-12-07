"""Route risk aggregation and recommendation ranking."""

from dataclasses import dataclass

from features.risk_engine.rules import RiskLevel


@dataclass(frozen=True)
class RouteRiskSummary:
    no_travel_miles: float
    severe_miles: float
    high_miles: float
    moderate_miles: float
    low_miles: float
    average_risk: float
    max_risk_level: int
    max_risk_label: str


def summarize_route_risk(checkpoints: list[dict], total_miles: float) -> RouteRiskSummary:
    """
    Compute mileage breakdown by risk level and distance-weighted average risk.
    Each checkpoint represents the segment from halfway to the previous checkpoint
    to halfway to the next checkpoint (Voronoi partition along the route).
    """
    if not checkpoints:
        return RouteRiskSummary(0.0, 0.0, 0.0, 0.0, round(total_miles, 2), 0.0, 0, "Low")

    buckets = {
        RiskLevel.LOW: 0.0,
        RiskLevel.MODERATE: 0.0,
        RiskLevel.HIGH: 0.0,
        RiskLevel.SEVERE: 0.0,
        RiskLevel.NO_TRAVEL: 0.0,
    }

    weighted_risk_sum = 0.0
    max_level = RiskLevel.LOW

    n = len(checkpoints)
    for i, cp in enumerate(checkpoints):
        d_prev = checkpoints[i - 1]["distance_miles"] if i > 0 else 0.0
        d_curr = cp["distance_miles"]
        d_next = checkpoints[i + 1]["distance_miles"] if i < n - 1 else total_miles

        seg_start = 0.0 if i == 0 else (d_prev + d_curr) / 2.0
        seg_end = total_miles if i == n - 1 else (d_curr + d_next) / 2.0
        seg_miles = max(0.0, seg_end - seg_start)

        level = RiskLevel(cp["risk"]["score"])
        buckets[level] += seg_miles
        weighted_risk_sum += seg_miles * int(level)
        if level > max_level:
            max_level = level

    avg_risk = weighted_risk_sum / total_miles if total_miles > 0 else 0.0

    return RouteRiskSummary(
        no_travel_miles=round(buckets[RiskLevel.NO_TRAVEL], 2),
        severe_miles=round(buckets[RiskLevel.SEVERE], 2),
        high_miles=round(buckets[RiskLevel.HIGH], 2),
        moderate_miles=round(buckets[RiskLevel.MODERATE], 2),
        low_miles=round(buckets[RiskLevel.LOW], 2),
        average_risk=round(avg_risk, 3),
        max_risk_level=int(max_level),
        max_risk_label=max_level.label,
    )


def rank_routes(routes: list[dict]) -> list[dict]:
    """
    Rank routes according to assessment recommendation priority:
      1. Fewest No-Travel miles (safety gate) & Fewest Severe miles
      2. Fewest High miles
      3. Lowest average risk
      4. Shortest travel time
    Annotates each route with `rank`, `is_recommended`, and `recommendation_reason`.
    """
    sorted_routes = sorted(
        routes,
        key=lambda r: (
            r["risk_summary"]["no_travel_miles"],
            r["risk_summary"]["severe_miles"],
            r["risk_summary"]["high_miles"],
            r["risk_summary"]["average_risk"],
            r["duration_minutes"],
        ),
    )

    for idx, route in enumerate(sorted_routes, start=1):
        route["rank"] = idx
        route["is_recommended"] = idx == 1
        s = route["risk_summary"]
        if idx == 1:
            if s["no_travel_miles"] > 0:
                route["recommendation_reason"] = (
                    f"Best available option (has {s['no_travel_miles']} No-Travel mi — delay departure recommended)"
                )
            elif s["severe_miles"] == 0 and s["high_miles"] == 0:
                route["recommendation_reason"] = (
                    f"Safest & cleanest corridor (0 Severe/High mi, avg risk {s['average_risk']:.2f}, {route['duration_minutes']} min)"
                )
            else:
                route["recommendation_reason"] = (
                    f"Lowest combined exposure ({s['severe_miles']} Severe mi, {s['high_miles']} High mi, avg risk {s['average_risk']:.2f})"
                )
        else:
            route["recommendation_reason"] = (
                f"Rank #{idx}: {s['severe_miles']} Severe mi, {s['high_miles']} High mi, {route['duration_minutes']} min"
            )

    return sorted_routes
