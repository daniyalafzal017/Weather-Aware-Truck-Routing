"""Request validation serializers for trip analysis."""

from datetime import datetime, timezone
from rest_framework import serializers


class TripAnalyzeSerializer(serializers.Serializer):
    origin = serializers.JSONField()
    destination = serializers.JSONField()
    departure_time = serializers.DateTimeField(default_timezone=timezone.utc)
    load_weight_lbs = serializers.FloatField(min_value=0, max_value=200000)
    sample_interval_miles = serializers.ChoiceField(choices=[10, 25, 50], default=25)

    def validate_origin(self, value):
        if isinstance(value, str) and not value.strip():
            raise serializers.ValidationError("Origin cannot be empty.")
        if isinstance(value, dict) and ("lat" not in value or "lon" not in value):
            raise serializers.ValidationError("Origin object must include lat and lon.")
        if not isinstance(value, (str, dict)):
            raise serializers.ValidationError("Origin must be a location string or {label, lat, lon}.")
        return value

    def validate_destination(self, value):
        if isinstance(value, str) and not value.strip():
            raise serializers.ValidationError("Destination cannot be empty.")
        if isinstance(value, dict) and ("lat" not in value or "lon" not in value):
            raise serializers.ValidationError("Destination object must include lat and lon.")
        if not isinstance(value, (str, dict)):
            raise serializers.ValidationError("Destination must be a location string or {label, lat, lon}.")
        return value

    def validate_departure_time(self, value: datetime) -> datetime:
        if value.tzinfo is None:
            return value.replace(tzinfo=timezone.utc)
        return value.astimezone(timezone.utc)
