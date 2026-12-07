"""Unit tests for risk rules, load escalation, route ranking, checkpoint sampling, and API."""

from datetime import datetime, timezone
from unittest.mock import patch

import pytest
from rest_framework.test import APIClient

from core.geo import sample_route_checkpoints
from features.risk_engine.recommender import rank_routes, summarize_route_risk
from features.risk_engine.rules import RiskLevel, WeatherSample, assess_checkpoint_risk
from features.routing.service import _extract_via_roads


class TestRiskThresholds:
    def test_wind_thresholds(self):
        assert assess_checkpoint_risk(WeatherSample(24.9, 0.0, 0.0), 10000).level == RiskLevel.LOW
        assert assess_checkpoint_risk(WeatherSample(25.0, 0.0, 0.0), 10000).level == RiskLevel.MODERATE
        assert assess_checkpoint_risk(WeatherSample(34.9, 0.0, 0.0), 10000).level == RiskLevel.MODERATE
        assert assess_checkpoint_risk(WeatherSample(35.0, 0.0, 0.0), 10000).level == RiskLevel.HIGH
        assert assess_checkpoint_risk(WeatherSample(45.0, 0.0, 0.0), 10000).level == RiskLevel.SEVERE
        assert assess_checkpoint_risk(WeatherSample(55.0, 0.0, 0.0), 10000).level == RiskLevel.NO_TRAVEL

    def test_rain_thresholds(self):
        assert assess_checkpoint_risk(WeatherSample(5.0, 0.09, 0.0), 10000).level == RiskLevel.LOW
        assert assess_checkpoint_risk(WeatherSample(5.0, 0.10, 0.0), 10000).level == RiskLevel.MODERATE
        assert assess_checkpoint_risk(WeatherSample(5.0, 0.25, 0.0), 10000).level == RiskLevel.MODERATE
        assert assess_checkpoint_risk(WeatherSample(5.0, 0.30, 0.0), 10000).level == RiskLevel.HIGH
        assert assess_checkpoint_risk(WeatherSample(5.0, 0.75, 0.0), 10000).level == RiskLevel.SEVERE
        assert assess_checkpoint_risk(WeatherSample(5.0, 1.05, 0.0), 10000).level == RiskLevel.NO_TRAVEL

    def test_snow_thresholds(self):
        assert assess_checkpoint_risk(WeatherSample(5.0, 0.0, 0.4), 10000).level == RiskLevel.LOW
        assert assess_checkpoint_risk(WeatherSample(5.0, 0.0, 0.5), 10000).level == RiskLevel.MODERATE
        assert assess_checkpoint_risk(WeatherSample(5.0, 0.0, 1.5), 10000).level == RiskLevel.HIGH
        assert assess_checkpoint_risk(WeatherSample(5.0, 0.0, 2.5), 10000).level == RiskLevel.SEVERE
        assert assess_checkpoint_risk(WeatherSample(5.0, 0.0, 3.1), 10000).level == RiskLevel.NO_TRAVEL


class TestLoadRules:
    def test_55_mph_no_travel_any_load(self):
        res = assess_checkpoint_risk(WeatherSample(55.0, 0.0, 0.0), 1000)
        assert res.level == RiskLevel.NO_TRAVEL

    def test_45_to_54_mph_over_30k_no_travel(self):
        under = assess_checkpoint_risk(WeatherSample(48.0, 0.0, 0.0), 30000)
        over = assess_checkpoint_risk(WeatherSample(48.0, 0.0, 0.0), 30001)
        assert under.level == RiskLevel.SEVERE
        assert not under.load_escalated
        assert over.level == RiskLevel.NO_TRAVEL
        assert over.load_escalated

    def test_35_to_44_mph_over_40k_severe(self):
        under = assess_checkpoint_risk(WeatherSample(40.0, 0.0, 0.0), 40000)
        over = assess_checkpoint_risk(WeatherSample(40.0, 0.0, 0.0), 40001)
        assert under.level == RiskLevel.HIGH
        assert not under.load_escalated
        assert over.level == RiskLevel.SEVERE
        assert over.load_escalated


class TestRecommendationAndSampling:
    def test_rank_routes_priority_order(self):
        routes = [
            {
                "route_id": "route-fast-risky",
                "duration_minutes": 180,
                "risk_summary": {
                    "no_travel_miles": 0.0,
                    "severe_miles": 25.0,
                    "high_miles": 0.0,
                    "average_risk": 0.5,
                },
            },
            {
                "route_id": "route-safe",
                "duration_minutes": 210,
                "risk_summary": {
                    "no_travel_miles": 0.0,
                    "severe_miles": 0.0,
                    "high_miles": 20.0,
                    "average_risk": 0.8,
                },
            },
            {
                "route_id": "route-no-travel",
                "duration_minutes": 150,
                "risk_summary": {
                    "no_travel_miles": 10.0,
                    "severe_miles": 0.0,
                    "high_miles": 0.0,
                    "average_risk": 0.3,
                },
            },
        ]
        ranked = rank_routes(routes)
        assert [r["route_id"] for r in ranked] == [
            "route-safe",
            "route-fast-risky",
            "route-no-travel",
        ]
        assert ranked[0]["is_recommended"] is True

    def test_checkpoint_sampling_intervals(self):
        # ~69 miles per degree of latitude
        coords = [(40.0, -88.0), (41.0, -88.0)]
        cps_25, total = sample_route_checkpoints(coords, total_duration_seconds=3600.0, interval_miles=25.0)
        assert 68.0 < total < 70.0
        assert cps_25[0].distance_miles == 0.0
        assert cps_25[1].distance_miles == 25.0
        assert cps_25[2].distance_miles == 50.0
        assert cps_25[-1].distance_miles == total
        assert cps_25[-1].eta_offset_seconds == 3600.0

    def test_summarize_route_risk(self):
        cps = [
            {"distance_miles": 0.0, "risk": {"score": 0}},
            {"distance_miles": 50.0, "risk": {"score": 3}},
            {"distance_miles": 100.0, "risk": {"score": 0}},
        ]
        summary = summarize_route_risk(cps, total_miles=100.0)
        assert summary.severe_miles == 50.0
        assert summary.low_miles == 50.0
        assert summary.average_risk == 1.5

    def test_extract_via_roads(self):
        raw = {
            "legs": [
                {
                    "summary": "Fallback Rd",
                    "steps": [
                        {"distance": 120000, "ref": "M-2", "name": "Lahore-Islamabad Motorway"},
                        {"distance": 45000, "ref": "N-5", "name": "Grand Trunk Road"},
                        {"distance": 500, "ref": "", "name": "Local Street"},
                    ],
                }
            ]
        }
        via = _extract_via_roads(raw)
        assert "M-2 (Lahore-Islamabad Motorway)" in via
        assert "N-5 (Grand Trunk Road)" in via


class TestTripAPI:
    def test_health_endpoint(self):
        client = APIClient()
        resp = client.get("/api/health/")
        assert resp.status_code == 200
        assert resp.json()["status"] == "ok"

    def test_analyze_validation_error(self):
        client = APIClient()
        resp = client.post(
            "/api/trips/analyze/",
            {
                "origin": "",
                "destination": "Chicago, IL",
                "departure_time": datetime.now(timezone.utc).isoformat(),
                "load_weight_lbs": 42000,
                "sample_interval_miles": 15,  # invalid interval
            },
            format="json",
        )
        assert resp.status_code == 400

    @patch("features.trip_planner.views.analyze_trip")
    def test_analyze_success(self, mock_analyze):
        mock_analyze.return_value = {"recommended_route_id": "route-1", "routes": [], "heatmap": {}}
        client = APIClient()
        resp = client.post(
            "/api/trips/analyze/",
            {
                "origin": "Denver, CO",
                "destination": "Kansas City, MO",
                "departure_time": "2026-12-07T10:00:00Z",
                "load_weight_lbs": 42000,
                "sample_interval_miles": 25,
            },
            format="json",
        )
        assert resp.status_code == 200
        assert resp.json()["recommended_route_id"] == "route-1"
