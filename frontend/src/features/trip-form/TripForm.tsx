import { useState } from "react";
import { CalendarClock, Loader2, Navigation, Scale, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { LocationAutocomplete } from "./LocationAutocomplete";
import type { GeoLocation, TripAnalyzeRequest } from "@/types/trip";
import { cn, toLocalDateTimeInputValue } from "@/lib/utils";

interface TripFormProps {
  loading: boolean;
  onSubmit: (payload: TripAnalyzeRequest) => void;
}

const INTERVAL_OPTIONS: (10 | 25 | 50)[] = [10, 25, 50];

const DEMO_CORRIDORS = [
  {
    name: "Denver → Kansas City",
    origin: "Denver, CO",
    destination: "Kansas City, MO",
    weight: 42000,
  },
  {
    name: "Chicago → Minneapolis",
    origin: "Chicago, IL",
    destination: "Minneapolis, MN",
    weight: 35000,
  },
  {
    name: "Seattle → Salt Lake City",
    origin: "Seattle, WA",
    destination: "Salt Lake City, UT",
    weight: 45000,
  },
];

export function TripForm({ loading, onSubmit }: TripFormProps) {
  const [originText, setOriginText] = useState("Denver, CO");
  const [originGeo, setOriginGeo] = useState<GeoLocation | undefined>(undefined);
  const [destText, setDestText] = useState("Kansas City, MO");
  const [destGeo, setDestGeo] = useState<GeoLocation | undefined>(undefined);

  const [departureLocal, setDepartureLocal] = useState(() =>
    toLocalDateTimeInputValue(new Date(Date.now() + 60 * 60 * 1000))
  );
  const [loadWeight, setLoadWeight] = useState<string>("42000");
  const [intervalMiles, setIntervalMiles] = useState<10 | 25 | 50>(25);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedDate = new Date(departureLocal);
    const isoDeparture = Number.isNaN(parsedDate.getTime())
      ? new Date().toISOString()
      : parsedDate.toISOString();

    onSubmit({
      origin: originGeo ?? originText,
      destination: destGeo ?? destText,
      departure_time: isoDeparture,
      load_weight_lbs: Math.max(0, Number(loadWeight) || 0),
      sample_interval_miles: intervalMiles,
    });
  };

  const applyPreset = (corridor: (typeof DEMO_CORRIDORS)[number]) => {
    setOriginText(corridor.origin);
    setOriginGeo(undefined);
    setDestText(corridor.destination);
    setDestGeo(undefined);
    setLoadWeight(String(corridor.weight));
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-3">
        <LocationAutocomplete
          label="Origin"
          placeholder="City, address, or lat, lon"
          value={originText}
          onChange={(text, geo) => {
            setOriginText(text);
            setOriginGeo(geo);
          }}
          dotColorClass="bg-emerald-500"
        />

        <LocationAutocomplete
          label="Destination"
          placeholder="City, address, or lat, lon"
          value={destText}
          onChange={(text, geo) => {
            setDestText(text);
            setDestGeo(geo);
          }}
          dotColorClass="bg-rose-500"
        />
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
        <div className="space-y-1.5">
          <label className="flex items-center gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-300">
            <CalendarClock className="h-3.5 w-3.5 text-cyan-600 dark:text-cyan-400" />
            Departure Time
          </label>
          <Input
            type="datetime-local"
            value={departureLocal}
            onChange={(e) => setDepartureLocal(e.target.value)}
            required
          />
        </div>

        <div className="space-y-1.5">
          <label className="flex items-center gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-300">
            <Scale className="h-3.5 w-3.5 text-cyan-600 dark:text-cyan-400" />
            Load Weight (lbs)
          </label>
          <Input
            type="number"
            min={0}
            max={200000}
            step={500}
            value={loadWeight}
            onChange={(e) => setLoadWeight(e.target.value)}
            placeholder="e.g. 42000"
            required
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-xs">
          <span className="font-medium text-slate-700 dark:text-slate-300">
            Weather Sampling Interval
          </span>
          <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
            Every {intervalMiles} mi
          </span>
        </div>
        <div className="grid grid-cols-3 gap-1.5 rounded-lg border border-slate-200 bg-slate-100 p-1 dark:border-slate-800 dark:bg-slate-950/70">
          {INTERVAL_OPTIONS.map((opt) => (
            <button
              key={opt}
              type="button"
              onClick={() => setIntervalMiles(opt)}
              className={cn(
                "rounded-md py-1.5 text-xs font-medium transition-all cursor-pointer",
                intervalMiles === opt
                  ? "bg-orange-500 text-white shadow-sm"
                  : "text-neutral-600 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-neutral-200"
              )}
            >
              {opt} miles
            </button>
          ))}
        </div>
      </div>

      <Button type="submit" disabled={loading} className="w-full" size="lg">
        {loading ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            Analyzing 3 Routes &amp; Forecast...
          </>
        ) : (
          <>
            <Navigation className="h-4 w-4" />
            Analyze Safest Routes
          </>
        )}
      </Button>

      <div className="pt-1">
        <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
          <Sparkles className="h-3 w-3 text-amber-500 dark:text-amber-400" />
          Quick Demo Corridors
        </div>
        <div className="flex flex-wrap gap-1.5">
          {DEMO_CORRIDORS.map((c) => (
            <button
              key={c.name}
              type="button"
              onClick={() => applyPreset(c)}
              className="rounded-md border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] text-slate-700 transition-colors hover:border-cyan-500/50 hover:text-cyan-700 dark:border-slate-800 dark:bg-slate-900/80 dark:text-slate-300 dark:hover:border-cyan-500/40 dark:hover:text-cyan-300 cursor-pointer"
            >
              {c.name}
            </button>
          ))}
        </div>
      </div>
    </form>
  );
}
