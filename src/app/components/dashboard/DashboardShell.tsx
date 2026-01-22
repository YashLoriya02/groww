"use client";

import { useDashboardStore } from "../../store/dashboard.store";
import FinanceCard from "../../components/widgets/FinanceCard";
import FinanceTable from "../../components/widgets/FinanceTable";
import FinanceChart from "../../components/widgets/FinanceChart";

export function DashboardShell() {
  const widgets = useDashboardStore((s) => s.widgets);

  return (
    <div className="min-h-[calc(100vh-72px)] p-6">
      {widgets.length === 0 ? (
        <div className="mx-auto mt-24 max-w-xl rounded-2xl border border-white/10 bg-white/5 p-10 text-center">
          <div className="text-2xl font-semibold">Build your Finance Dashboard</div>
          <div className="mt-2 text-white/70">
            Add a widget to connect a finance API and start monitoring data in real-time.
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-12 gap-4">
          {widgets.map((w) => (
            <div key={w.id} className="col-span-12 md:col-span-6 xl:col-span-4">
              {w.kind === "card" && <FinanceCard widget={w} />}
              {w.kind === "table" && <FinanceTable widget={w} />}
              {w.kind === "chart" && <FinanceChart widget={w} />}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
