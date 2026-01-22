import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { WidgetConfig } from "../types/dashboard";

type DashboardState = {
  widgets: WidgetConfig[];
  addWidget: (w: WidgetConfig) => void;
  deleteWidget: (id: string) => void;
  updateWidget: (id: string, patch: Partial<WidgetConfig>) => void;
};

export const useDashboardStore = create<DashboardState>()(
  persist(
    (set, get) => ({
      widgets: [],

      addWidget: (w) =>
        set((s) => ({
          widgets: [w, ...s.widgets],
        })),

      deleteWidget: (id) =>
        set((s) => ({
          widgets: s.widgets.filter((w) => w.id !== id),
        })),

      updateWidget: (id, patch) =>
        set((s) => ({
          widgets: s.widgets.map((w) => (w.id === id ? { ...w, ...patch } : w)),
        })),
    }),
    {
      name: "finboard.v1", // localStorage persistence required :contentReference[oaicite:2]{index=2}
    }
  )
);
