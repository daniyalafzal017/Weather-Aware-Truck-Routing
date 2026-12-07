import { ShieldCheck } from "lucide-react";

export function RiskRulesCard() {
  return (
    <div className="space-y-3 text-xs text-slate-700 dark:text-slate-300">
      <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-950/70">
        <div className="mb-2 flex items-center gap-1.5 font-semibold text-slate-900 dark:text-slate-100">
          <ShieldCheck className="h-4 w-4 text-cyan-600 dark:text-cyan-400" />
          Weather Thresholds
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[11px]">
            <thead className="border-b border-slate-200 text-slate-500 dark:border-slate-800 dark:text-slate-400">
              <tr>
                <th className="py-1.5 pr-2">Metric</th>
                <th className="py-1.5 px-1 text-emerald-600 dark:text-emerald-400">Low</th>
                <th className="py-1.5 px-1 text-amber-600 dark:text-amber-400">Mod</th>
                <th className="py-1.5 px-1 text-orange-600 dark:text-orange-400">High</th>
                <th className="py-1.5 px-1 text-red-600 dark:text-red-400">Severe</th>
                <th className="py-1.5 pl-1 text-fuchsia-600 dark:text-fuchsia-400">No Travel</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/80 font-mono dark:divide-slate-800/70">
              <tr>
                <td className="py-1.5 pr-2 font-sans text-slate-800 dark:text-slate-200">
                  Wind (mph)
                </td>
                <td className="px-1">&lt;25</td>
                <td className="px-1">25–34</td>
                <td className="px-1">35–44</td>
                <td className="px-1">45–54</td>
                <td className="pl-1">≥55</td>
              </tr>
              <tr>
                <td className="py-1.5 pr-2 font-sans text-slate-800 dark:text-slate-200">
                  Rain (in/hr)
                </td>
                <td className="px-1">&lt;0.10</td>
                <td className="px-1">0.10–0.25</td>
                <td className="px-1">0.25–0.50</td>
                <td className="px-1">0.50–1.00</td>
                <td className="pl-1">&gt;1.00</td>
              </tr>
              <tr>
                <td className="py-1.5 pr-2 font-sans text-slate-800 dark:text-slate-200">
                  Snow (in/hr)
                </td>
                <td className="px-1">&lt;0.5</td>
                <td className="px-1">0.5–1.0</td>
                <td className="px-1">1.0–2.0</td>
                <td className="px-1">2.0–3.0</td>
                <td className="pl-1">&gt;3.0</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3 space-y-1.5 dark:border-slate-800 dark:bg-slate-950/70">
        <div className="font-semibold text-slate-900 dark:text-slate-100">
          Load Weight Escalation Rules
        </div>
        <ul className="list-disc pl-4 space-y-1 text-[11px] text-slate-600 dark:text-slate-400">
          <li>
            <span className="text-fuchsia-700 dark:text-fuchsia-300 font-medium">≥55 mph wind</span>{" "}
            → No Travel for any load
          </li>
          <li>
            <span className="text-fuchsia-700 dark:text-fuchsia-300 font-medium">
              45–54 mph + &gt;30,000 lb
            </span>{" "}
            → No Travel
          </li>
          <li>
            <span className="text-red-700 dark:text-red-300 font-medium">
              35–44 mph + &gt;40,000 lb
            </span>{" "}
            → Severe
          </li>
        </ul>
      </div>

      <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3 space-y-1 dark:border-slate-800 dark:bg-slate-950/70">
        <div className="font-semibold text-slate-900 dark:text-slate-100">
          Route Recommendation Priority
        </div>
        <ol className="list-decimal pl-4 space-y-0.5 text-[11px] text-slate-600 dark:text-slate-400">
          <li>Fewest No-Travel &amp; Severe miles</li>
          <li>Fewest High miles</li>
          <li>Lowest distance-weighted average risk</li>
          <li>Shortest travel time</li>
        </ol>
      </div>
    </div>
  );
}
