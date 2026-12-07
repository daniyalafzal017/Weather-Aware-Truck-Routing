import { Globe, Map as MapIcon, Minus, Plus, SlidersHorizontal } from "lucide-react";

interface LandingMapPreviewProps {
  onStart: () => void;
}

export function LandingMapPreview({ onStart }: LandingMapPreviewProps) {
  return (
    <div className="relative h-[460px] sm:h-[520px] w-full overflow-hidden rounded-3xl border border-neutral-200/90 bg-gradient-to-br from-[#2b343b] via-[#1f262b] to-[#161b1f] shadow-2xl shadow-neutral-900/15 dark:border-neutral-800 dark:shadow-black/60">
      <div className="absolute left-4 top-4 z-10 flex items-center gap-2">
        <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-white/10 text-white backdrop-blur-md">
          <MapIcon className="h-4 w-4" />
        </span>
        <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-neutral-300 backdrop-blur-md">
          <Globe className="h-4 w-4" />
        </span>
      </div>

      <button
        type="button"
        onClick={onStart}
        title="Start New Route"
        className="absolute right-4 top-4 z-10 flex h-10 w-10 items-center justify-center rounded-xl bg-orange-500 text-white shadow-lg shadow-orange-500/35 transition-transform hover:scale-105 hover:bg-orange-400 cursor-pointer"
      >
        <Plus className="h-5 w-5" />
      </button>

      <svg
        viewBox="0 0 420 520"
        className="h-full w-full select-none"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path
          d="M65 110 L135 88 L215 70 L285 95 L325 145 L305 215 L265 275 L235 335 L205 385 L182 340 L155 290 L110 235 L68 185 Z"
          fill="#3a454d"
          fillOpacity="0.68"
        />
        <path d="M235 335 L265 375 L252 440 L215 415 Z" fill="#3a454d" fillOpacity="0.45" />
        <path d="M42 135 L95 118 L120 158 L82 195 L38 175 Z" fill="#495761" fillOpacity="0.85" />

        <path d="M78 148 Q 145 128 208 118" stroke="#f97316" strokeWidth="2" strokeOpacity="0.85" />
        <path d="M78 148 Q 112 195 104 238" stroke="#f97316" strokeWidth="1.8" strokeOpacity="0.7" />
        <path d="M78 148 Q 185 215 232 365" stroke="#f97316" strokeWidth="2.2" strokeOpacity="0.9" />

        <circle cx="78" cy="148" r="14" fill="#f97316" fillOpacity="0.25" />
        <circle cx="78" cy="148" r="8" fill="#f97316" />
        <circle cx="78" cy="148" r="3" fill="#ffffff" />

        <circle cx="208" cy="118" r="10" stroke="#f97316" strokeOpacity="0.5" strokeWidth="1.5" />
        <circle cx="208" cy="118" r="4" fill="#ffffff" />
        <circle cx="104" cy="238" r="10" stroke="#f97316" strokeOpacity="0.5" strokeWidth="1.5" />
        <circle cx="104" cy="238" r="4" fill="#ffffff" />
        <circle cx="232" cy="365" r="11" stroke="#f97316" strokeOpacity="0.6" strokeWidth="1.5" />
        <circle cx="232" cy="365" r="4.5" fill="#ffffff" />
      </svg>

      <div className="absolute bottom-5 left-5 z-10 flex h-24 w-24 items-center justify-center rounded-full border border-white/15 bg-black/35 backdrop-blur-md shadow-xl">
        <span className="absolute top-1.5 text-[10px] font-bold text-orange-400">N</span>
        <span className="absolute bottom-1.5 text-[10px] font-semibold text-neutral-400">S</span>
        <span className="absolute left-2 text-[10px] font-semibold text-neutral-400">W</span>
        <span className="absolute right-2 text-[10px] font-semibold text-neutral-400">E</span>
        <div className="h-11 w-11 rounded-full bg-white shadow-inner ring-4 ring-white/15" />
      </div>

      <div className="absolute bottom-5 right-4 z-10 flex flex-col gap-2">
        {[
          { icon: SlidersHorizontal, label: "Open route filters" },
          { icon: Plus, label: "Zoom in" },
          { icon: Minus, label: "Zoom out" },
        ].map(({ icon: Icon, label }) => (
          <button
            key={label}
            type="button"
            onClick={onStart}
            aria-label={label}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-white/10 text-neutral-200 backdrop-blur-md hover:bg-white/20 cursor-pointer"
          >
            <Icon className="h-4 w-4" />
          </button>
        ))}
      </div>
    </div>
  );
}
