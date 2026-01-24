import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { WidgetConfig, WidgetLayout, WidgetData, DashboardState } from '../types/widget';

interface DashboardStore extends DashboardState {
  addWidget: (widget: WidgetConfig) => void;
  updateWidget: (id: string, updates: Partial<WidgetConfig>) => void;
  removeWidget: (id: string) => void;
  duplicateWidget: (id: string) => void;

  updateLayouts: (layouts: WidgetLayout[]) => void;

  setWidgetData: (id: string, data: WidgetData) => void;
  setWidgetLoading: (id: string, loading: boolean) => void;
  setWidgetError: (id: string, error: string | null) => void;

  toggleTheme: () => void;
  setTheme: (theme: 'light' | 'dark') => void;

  exportConfig: () => string;
  importConfig: (config: string) => boolean;

  resetDashboard: () => void;
}

const initialState: DashboardState = {
  widgets: [],
  layouts: [],
  widgetData: {},
  theme: 'dark',
};

export const useDashboardStore = create<DashboardStore>()(
  persist(
    (set, get) => ({
      ...initialState,

      addWidget: (widget) => set((state) => {
        const newLayout: WidgetLayout = {
          i: widget.id,
          x: (state.layouts.length * 4) % 12,
          y: Infinity,
          w: widget.type === 'table' ? 6 : 4,
          h: widget.type === 'table' ? 4 : 2,
          minW: 4,
          minH: 0.5,
        };

        return {
          widgets: [...state.widgets, widget],
          layouts: [...state.layouts, newLayout],
          widgetData: {
            ...state.widgetData,
            [widget.id]: { data: null, loading: false, error: null, lastUpdated: null }
          }
        };
      }),

      duplicateWidget: (id) => {
        const w = get().widgets.find((x) => x.id === id);
        if (!w) return;
        const copy: WidgetConfig = {
          ...w,
          id: crypto.randomUUID(),
          name: `${w.name} (Copy)`,
          createdAt: Date.now(),
          updatedAt: Date.now(),
        };
        set((s) => ({ widgets: [...s.widgets, copy] }));
      },

      updateWidget: (id, updates) => set((state) => ({
        widgets: state.widgets.map((w) =>
          w.id === id ? { ...w, ...updates, updatedAt: Date.now() } : w
        )
      })),

      removeWidget: (id) => set((state) => {
        const { [id]: _, ...restData } = state.widgetData;
        return {
          widgets: state.widgets.filter((w) => w.id !== id),
          layouts: state.layouts.filter((l) => l.i !== id),
          widgetData: restData
        };
      }),

      updateLayouts: (layouts) => set({ layouts }),

      setWidgetData: (id, data) => set((state) => ({
        widgetData: { ...state.widgetData, [id]: data }
      })),

      setWidgetLoading: (id, loading) => set((state) => ({
        widgetData: {
          ...state.widgetData,
          [id]: { ...state.widgetData[id], loading }
        }
      })),

      setWidgetError: (id, error) => set((state) => ({
        widgetData: {
          ...state.widgetData,
          [id]: { ...state.widgetData[id], error, loading: false }
        }
      })),

      toggleTheme: () => set((state) => {
        const newTheme = state.theme === 'light' ? 'dark' : 'light';
        document.documentElement.classList.toggle('dark', newTheme === 'dark');
        return { theme: newTheme };
      }),

      setTheme: (theme) => set(() => {
        document.documentElement.classList.toggle('dark', theme === 'dark');
        return { theme };
      }),

      exportConfig: () => {
        const { widgets, layouts, theme } = get();
        return JSON.stringify({ widgets, layouts, theme }, null, 2);
      },

      importConfig: (config) => {
        try {
          const parsed = JSON.parse(config);
          if (parsed.widgets && parsed.layouts) {
            set({
              widgets: parsed.widgets,
              layouts: parsed.layouts,
              theme: parsed.theme || 'dark',
              widgetData: {}
            });
            return true;
          }
          return false;
        } catch {
          return false;
        }
      },

      resetDashboard: () => set(initialState),
    }),
    {
      name: 'finboard-dashboard',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        widgets: state.widgets,
        layouts: state.layouts,
        theme: state.theme,
      }),
    }
  )
);
