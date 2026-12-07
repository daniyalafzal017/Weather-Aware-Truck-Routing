"""Deterministic weather & load risk classification engine."""

from dataclasses import dataclass
from enum import IntEnum


class RiskLevel(IntEnum):
    LOW = 0
    MODERATE = 1
    HIGH = 2
    SEVERE = 3
    NO_TRAVEL = 4

    @property
    def label(self) -> str:
        return {
            RiskLevel.LOW: "Low",
            RiskLevel.MODERATE: "Moderate",
            RiskLevel.HIGH: "High",
            RiskLevel.SEVERE: "Severe",
            RiskLevel.NO_TRAVEL: "No Travel",
        }[self]


@dataclass(frozen=True)
class WeatherSample:
    wind_mph: float
    rain_in_hr: float
    snow_in_hr: float
    temperature_f: float | None = None
    wind_dir_deg: float = 0.0


@dataclass(frozen=True)
class RiskAssessment:
    level: RiskLevel
    label: str
    score: int
    wind_risk: str
    rain_risk: str
    snow_risk: str
    load_escalated: bool
    reasons: list[str]


def classify_wind(wind_mph: float) -> RiskLevel:
    if wind_mph >= 55.0:
        return RiskLevel.NO_TRAVEL
    if wind_mph >= 45.0:
        return RiskLevel.SEVERE
    if wind_mph >= 35.0:
        return RiskLevel.HIGH
    if wind_mph >= 25.0:
        return RiskLevel.MODERATE
    return RiskLevel.LOW


def classify_rain(rain_in_hr: float) -> RiskLevel:
    if rain_in_hr > 1.00:
        return RiskLevel.NO_TRAVEL
    if rain_in_hr > 0.50:
        return RiskLevel.SEVERE
    if rain_in_hr > 0.25:
        return RiskLevel.HIGH
    if rain_in_hr >= 0.10:
        return RiskLevel.MODERATE
    return RiskLevel.LOW


def classify_snow(snow_in_hr: float) -> RiskLevel:
    if snow_in_hr > 3.0:
        return RiskLevel.NO_TRAVEL
    if snow_in_hr > 2.0:
        return RiskLevel.SEVERE
    if snow_in_hr > 1.0:
        return RiskLevel.HIGH
    if snow_in_hr >= 0.5:
        return RiskLevel.MODERATE
    return RiskLevel.LOW


def assess_checkpoint_risk(weather: WeatherSample, load_weight_lbs: float) -> RiskAssessment:
    """
    Classify weather risk at a checkpoint using the assessment thresholds
    and load-weight escalation rules.
    """
    wind_level = classify_wind(weather.wind_mph)
    rain_level = classify_rain(weather.rain_in_hr)
    snow_level = classify_snow(weather.snow_in_hr)

    reasons: list[str] = []
    if wind_level > RiskLevel.LOW:
        reasons.append(f"Wind {weather.wind_mph:.1f} mph ({wind_level.label})")
    if rain_level > RiskLevel.LOW:
        reasons.append(f"Rain {weather.rain_in_hr:.2f} in/hr ({rain_level.label})")
    if snow_level > RiskLevel.LOW:
        reasons.append(f"Snow {weather.snow_in_hr:.2f} in/hr ({snow_level.label})")

    load_level = RiskLevel.LOW
    load_escalated = False

    # Load rules:
    # - >=55 mph -> No Travel for any load
    # - 45-54 mph + >30,000 lb -> No Travel
    # - 35-44 mph + >40,000 lb -> Severe
    if weather.wind_mph >= 55.0:
        load_level = RiskLevel.NO_TRAVEL
    elif 45.0 <= weather.wind_mph < 55.0 and load_weight_lbs > 30000:
        load_level = RiskLevel.NO_TRAVEL
        load_escalated = True
        reasons.append(
            f"Load escalation: {weather.wind_mph:.1f} mph wind with {load_weight_lbs:,.0f} lb (>30,000 lb) -> No Travel"
        )
    elif 35.0 <= weather.wind_mph < 45.0 and load_weight_lbs > 40000:
        load_level = RiskLevel.SEVERE
        load_escalated = True
        reasons.append(
            f"Load escalation: {weather.wind_mph:.1f} mph wind with {load_weight_lbs:,.0f} lb (>40,000 lb) -> Severe"
        )

    final_level = max(wind_level, rain_level, snow_level, load_level)
    if not reasons:
        reasons.append("Clear/low-risk driving conditions")

    return RiskAssessment(
        level=final_level,
        label=final_level.label,
        score=int(final_level),
        wind_risk=wind_level.label,
        rain_risk=rain_level.label,
        snow_risk=snow_level.label,
        load_escalated=load_escalated,
        reasons=reasons,
    )
