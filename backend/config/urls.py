"""Root URL configuration."""

from django.urls import path, re_path

from features.trip_planner.views import (
    FrontendAppView,
    GeocodeSearchView,
    HealthView,
    TripAnalyzeView,
)

urlpatterns = [
    path("api/health/", HealthView.as_view(), name="health"),
    path("api/geocode/", GeocodeSearchView.as_view(), name="geocode-search"),
    path("api/trips/analyze/", TripAnalyzeView.as_view(), name="trip-analyze"),
    re_path(r"^(?!api/).*$", FrontendAppView.as_view(), name="frontend-spa"),
]
