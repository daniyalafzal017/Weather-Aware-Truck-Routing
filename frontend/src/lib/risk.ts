export const RISK_COLORS: Record<
  number,
  {
    hex: string;
    badge: string;
    dot: string;
    label: string;
  }
> = {
  0: {
    hex: "#10b981",
    badge:
      "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30",
    dot: "bg-emerald-500 dark:bg-emerald-400",
    label: "Low",
  },
  1: {
    hex: "#f59e0b",
    badge:
      "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30",
    dot: "bg-amber-500 dark:bg-amber-400",
    label: "Moderate",
  },
  2: {
    hex: "#f97316",
    badge:
      "bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-500/15 dark:text-orange-300 dark:border-orange-500/30",
    dot: "bg-orange-500 dark:bg-orange-400",
    label: "High",
  },
  3: {
    hex: "#ef4444",
    badge:
      "bg-red-50 text-red-700 border-red-200 dark:bg-red-500/15 dark:text-red-300 dark:border-red-500/30",
    dot: "bg-red-500 dark:bg-red-400",
    label: "Severe",
  },
  4: {
    hex: "#d946ef",
    badge:
      "bg-fuchsia-50 text-fuchsia-700 border-fuchsia-200 dark:bg-fuchsia-500/20 dark:text-fuchsia-200 dark:border-fuchsia-500/40",
    dot: "bg-fuchsia-500 dark:bg-fuchsia-400",
    label: "No Travel",
  },
};

export const ROUTE_PALETTE = [
  { stroke: "#0284c7", muted: "#7dd3fc" }, // Route rank 1 (Recommended) - Sky/Cyan
  { stroke: "#7c3aed", muted: "#c4b5fd" }, // Route rank 2 - Violet
  { stroke: "#e11d48", muted: "#fda4af" }, // Route rank 3 - Rose
];
