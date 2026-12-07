import { Compass, Home, Route as RouteIcon, Settings2, ShieldCheck } from "lucide-react";

interface SidebarRailProps {
  activeTab: string;
  hasSelectedRoute: boolean;
  onSelectTab: (tab: string) => void;
  onOpenHome: () => void;
  onOpenSettings: () => void;
}

export function SidebarRail({
  activeTab,
  hasSelectedRoute,
  onSelectTab,
  onOpenHome,
  onOpenSettings,
}: SidebarRailProps) {
  return (
    <nav className="hidden lg:flex w-13 shrink-0 flex-col items-center justify-between rounded-2xl border border-neutral-200/90 bg-white py-3 shadow-xs dark:border-neutral-800 dark:bg-[#1a1b1f]">
      <div className="flex flex-col items-center gap-2">
        <button
          type="button"
          onClick={onOpenHome}
          title="Landing Page"
          className="flex h-9 w-9 items-center justify-center rounded-xl text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900 dark:text-neutral-400 dark:hover:bg-neutral-800 dark:hover:text-white cursor-pointer"
        >
          <Home className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => onSelectTab("routes")}
          title="Routes"
          className={`flex h-9 w-9 items-center justify-center rounded-xl transition-all cursor-pointer ${
            activeTab === "routes"
              ? "bg-orange-500 text-white shadow-md shadow-orange-500/25"
              : "text-neutral-500 hover:bg-neutral-100 dark:text-neutral-400 dark:hover:bg-neutral-800"
          }`}
        >
          <RouteIcon className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => hasSelectedRoute && onSelectTab("checkpoints")}
          title="Checkpoints"
          disabled={!hasSelectedRoute}
          className={`flex h-9 w-9 items-center justify-center rounded-xl transition-all cursor-pointer disabled:opacity-40 ${
            activeTab === "checkpoints"
              ? "bg-orange-500 text-white shadow-md shadow-orange-500/25"
              : "text-neutral-500 hover:bg-neutral-100 dark:text-neutral-400 dark:hover:bg-neutral-800"
          }`}
        >
          <Compass className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => onSelectTab("rules")}
          title="Risk & Load Rules"
          className={`flex h-9 w-9 items-center justify-center rounded-xl transition-all cursor-pointer ${
            activeTab === "rules"
              ? "bg-orange-500 text-white shadow-md shadow-orange-500/25"
              : "text-neutral-500 hover:bg-neutral-100 dark:text-neutral-400 dark:hover:bg-neutral-800"
          }`}
        >
          <ShieldCheck className="h-4 w-4" />
        </button>
      </div>
      <button
        type="button"
        onClick={onOpenSettings}
        title="Units & Settings"
        className="flex h-9 w-9 items-center justify-center rounded-xl text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900 dark:text-neutral-400 dark:hover:bg-neutral-800 dark:hover:text-white cursor-pointer"
      >
        <Settings2 className="h-4 w-4" />
      </button>
    </nav>
  );
}
