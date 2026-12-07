export interface GeoLocation {
  label: string;
  lat: number;
  lon: number;
}

export interface CheckpointWeather {
  wind_mph: number;
  rain_in_hr: number;
  snow_in_hr: number;
  temperature_f: number | null;
}

export interface CheckpointRisk {
  score: number; // 0=Low, 1=Moderate, 2=High, 3=Severe, 4=No Travel
  label: "Low" | "Moderate" | "High" | "Severe" | "No Travel";
  wind_risk: string;
  rain_risk: string;
  snow_risk: string;
  load_escalated: boolean;
  reasons: string[];
}

export interface Checkpoint {
  index: number;
  lat: number;
  lon: number;
  location_name?: string;
  distance_miles: number;
  eta: string;
  eta_offset_minutes: number;
  weather: CheckpointWeather;
  risk: CheckpointRisk;
}

export interface RouteRiskSummary {
  no_travel_miles: number;
  severe_miles: number;
  high_miles: number;
  moderate_miles: number;
  low_miles: number;
  average_risk: number;
  max_risk_level: number;
  max_risk_label: string;
}

export interface RouteOption {
  route_id: string;
  name: string;
  distance_miles: number;
  duration_minutes: number;
  estimated_arrival: string;
  geometry: [number, number][];
  checkpoints: Checkpoint[];
  risk_summary: RouteRiskSummary;
  rank: number;
  is_recommended: boolean;
  recommendation_reason: string;
}

export interface HeatmapFrame {
  hour_offset: number;
  timestamp: string;
  /** [wind_mph, rain_in_hr, snow_in_hr, risk_score, wind_dir_deg?, snow_depth_in?] per point */
  values: [number, number, number, number, number?, number?][];
}

export interface HeatmapData {
  points: [number, number][];
  frames: HeatmapFrame[];
}

export interface LiveWeatherPoint {
  location: string;
  lat: number;
  lon: number;
  condition: string;
  temperature_f: number;
  humidity_pct: number;
  wind_mph: number;
  wind_gusts_mph: number;
  rain_in_hr: number;
  snow_in_hr: number;
  observed_at: string;
}

export interface TripAnalyzeResponse {
  trip: {
    origin: GeoLocation;
    destination: GeoLocation;
    departure_time: string;
    load_weight_lbs: number;
    sample_interval_miles: 10 | 25 | 50;
  };
  recommended_route_id: string;
  routes: RouteOption[];
  heatmap: HeatmapData;
  live_weather?: LiveWeatherPoint[];
}

export interface TripAnalyzeRequest {
  origin: string | GeoLocation;
  destination: string | GeoLocation;
  departure_time: string;
  load_weight_lbs: number;
  sample_interval_miles: 10 | 25 | 50;
}

export type HeatmapMetric = "risk" | "wind" | "rain" | "snow";
