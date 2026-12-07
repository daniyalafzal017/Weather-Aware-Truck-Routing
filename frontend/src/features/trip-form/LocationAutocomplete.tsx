import { useEffect, useRef, useState } from "react";
import { Loader2, MapPin, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { geocodeSearch } from "@/lib/api";
import type { GeoLocation } from "@/types/trip";
import { cn } from "@/lib/utils";

interface LocationAutocompleteProps {
  label: string;
  placeholder: string;
  value: string;
  onChange: (text: string, resolved?: GeoLocation) => void;
  dotColorClass?: string;
}

export function LocationAutocomplete({
  label,
  placeholder,
  value,
  onChange,
  dotColorClass = "bg-cyan-500",
}: LocationAutocompleteProps) {
  const [suggestions, setSuggestions] = useState<GeoLocation[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const skipNextFetchRef = useRef(false);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    if (skipNextFetchRef.current) {
      skipNextFetchRef.current = false;
      return;
    }

    const q = value.trim();
    if (q.length < 2) {
      setSuggestions([]);
      setOpen(false);
      return;
    }

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setLoading(true);
      try {
        const res = await geocodeSearch(q, controller.signal);
        setSuggestions(res);
        setOpen(res.length > 0);
      } catch {
        // Ignore aborted requests
      } finally {
        setLoading(false);
      }
    }, 280);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [value]);

  const handleSelect = (loc: GeoLocation) => {
    skipNextFetchRef.current = true;
    onChange(loc.label, loc);
    setOpen(false);
  };

  return (
    <div ref={containerRef} className="relative space-y-1.5">
      <label className="flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300">
        <span className={cn("h-2 w-2 rounded-full", dotColorClass)} />
        {label}
      </label>
      <div className="relative">
        <Input
          value={value}
          onChange={(e) => onChange(e.target.value, undefined)}
          onFocus={() => suggestions.length > 0 && setOpen(true)}
          placeholder={placeholder}
          className="pr-8"
          required
        />
        {loading ? (
          <Loader2 className="absolute right-2.5 top-2.5 h-4 w-4 animate-spin text-slate-400" />
        ) : value ? (
          <button
            type="button"
            onClick={() => {
              onChange("", undefined);
              setSuggestions([]);
              setOpen(false);
            }}
            className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-700 dark:text-slate-500 dark:hover:text-slate-200 cursor-pointer"
            aria-label={`Clear ${label}`}
          >
            <X className="h-4 w-4" />
          </button>
        ) : null}
      </div>

      {open && suggestions.length > 0 && (
        <ul className="absolute z-50 mt-1 max-h-52 w-full overflow-auto rounded-lg border border-slate-200 bg-white p-1 shadow-xl backdrop-blur-md dark:border-slate-700/90 dark:bg-slate-900/95 dark:shadow-2xl">
          {suggestions.map((loc, idx) => (
            <li key={`${loc.lat}-${loc.lon}-${idx}`}>
              <button
                type="button"
                onClick={() => handleSelect(loc)}
                className="flex w-full items-start gap-2 rounded-md px-2.5 py-2 text-left text-xs text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800/90 cursor-pointer"
              >
                <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-cyan-600 dark:text-cyan-400" />
                <span className="line-clamp-2">{loc.label}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
