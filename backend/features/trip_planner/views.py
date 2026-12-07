"""DRF API views and SPA fallback view."""

from django.conf import settings
from django.http import HttpResponse
from django.views.generic import View
from rest_framework import status
from rest_framework.response import Response
from rest_framework.views import APIView

from features.geocoding.service import search_locations
from features.trip_planner.serializers import TripAnalyzeSerializer
from features.trip_planner.service import analyze_trip


class HealthView(APIView):
    def get(self, request):
        return Response({"status": "ok", "service": "weather-aware-truck-routing"})


class GeocodeSearchView(APIView):
    def get(self, request):
        q = request.query_params.get("q", "").strip()
        if len(q) < 2:
            return Response({"results": []})
        results = search_locations(q, limit=5)
        return Response({"results": results})


class TripAnalyzeView(APIView):
    def post(self, request):
        serializer = TripAnalyzeSerializer(data=request.data)
        if not serializer.is_valid():
            return Response(
                {"error": "Invalid trip parameters", "details": serializer.errors},
                status=status.HTTP_400_BAD_REQUEST,
            )

        data = serializer.validated_data
        try:
            result = analyze_trip(
                origin_input=data["origin"],
                destination_input=data["destination"],
                departure_utc=data["departure_time"],
                load_weight_lbs=data["load_weight_lbs"],
                sample_interval_miles=int(data["sample_interval_miles"]),
            )
            return Response(result, status=status.HTTP_200_OK)
        except ValueError as exc:
            return Response({"error": str(exc)}, status=status.HTTP_400_BAD_REQUEST)
        except Exception as exc:
            return Response(
                {"error": "Failed to analyze trip routes and weather.", "details": str(exc)},
                status=status.HTTP_502_BAD_GATEWAY,
            )


class FrontendAppView(View):
    """Serve built React SPA index.html for single-service free-tier deployments."""

    def get(self, request, *args, **kwargs):
        index_file = settings.FRONTEND_DIST_DIR / "index.html"
        if index_file.exists():
            return HttpResponse(index_file.read_text(encoding="utf-8"), content_type="text/html")
        return HttpResponse(
            "Frontend build not found. Run `npm run build` in frontend/ or use Vite dev server.",
            status=404,
        )
