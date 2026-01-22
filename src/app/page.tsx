"use client";

import { useState } from "react";
import { DashboardShell } from "./components/dashboard/DashboardShell";
import AddWidgetModal from "./components/dashboard/AddWidgetModal";
import { Plus } from "lucide-react";

export default function Home() {
  const [open, setOpen] = useState(false);

  return (
    <main>
      <header className="sticky top-0 z-10 flex h-18 items-center justify-between border-b border-white/10 bg-[#0b1220]/80 px-6 backdrop-blur">
        <div>
          <div className="text-lg font-semibold">FinBoard</div>
          <div className="text-xs text-white/60">
            Connect APIs and build your custom dashboard
          </div>
        </div>

        <button
          onClick={() => setOpen(true)}
          className="rounded-xl flex items-center gap-2 bg-emerald-500 px-4 py-2 text-sm font-semibold text-black hover:bg-emerald-400 active:scale-[0.99]"
        >
          <Plus className="h-4 w-4" /> 
          Add Widget
        </button>
      </header>

      <DashboardShell />

      <AddWidgetModal open={open} onClose={() => setOpen(false)} />
    </main>
  );
}
