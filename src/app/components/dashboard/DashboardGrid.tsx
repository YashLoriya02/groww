"use client";

import { useMemo, useCallback, useState, useEffect, useRef } from "react";
import GridLayout from "react-grid-layout";
import { useDashboardStore } from "../../store/dashboardStore";
import { WidgetRenderer } from "../../components/widgets/WidgetRenderer";
import "react-grid-layout/css/styles.css";
import "react-resizable/css/styles.css";
import { EditWidgetModal } from "./EditWidgetModal";
import { WidgetConfig } from "@/app/types/widget";
import { Plus } from "lucide-react";

interface LayoutItem {
  i: string;
  x: number;
  y: number;
  w: number;
  h: number;
  minW?: number;
  minH?: number;
}

const ReactGridLayout = GridLayout as any;

interface DashboardGridProps {
  onAddWidget: () => void;
}

export function DashboardGrid({ onAddWidget }: DashboardGridProps) {
  const { widgets, layouts, updateLayouts, theme } = useDashboardStore();
  const containerRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(1200);
  const [isMobile, setIsMobile] = useState(false);
  const [showEditModal, setShowEditModal] = useState<WidgetConfig | null>(null);

  useEffect(() => {
    const updateWidth = () => {
      if (containerRef.current) setWidth(containerRef.current.offsetWidth);
    };
    updateWidth();
    window.addEventListener("resize", updateWidth);
    return () => window.removeEventListener("resize", updateWidth);
  }, []);

  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth < 768);
    onResize();
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  const gridLayout: LayoutItem[] = useMemo(() => {
    return layouts.map((l) => ({
      i: l.i,
      x: isMobile ? 0 : l.x,
      y: l.y,
      w: isMobile ? 11 : l.w,
      h: Math.max(1, Math.round(l.h || 1)),
      minW: isMobile ? 1 : l.minW || 2,
      minH: Math.max(1, Math.round(l.minH || 1)),
    }));
  }, [layouts, isMobile]);

  const handleLayoutChange = useCallback(
    (newLayout: LayoutItem[]) => {
      updateLayouts(
        newLayout.map((l) => ({
          i: l.i,
          x: isMobile ? 0 : l.x,
          y: l.y,
          w: isMobile ? 1 : l.w,
          h: Math.max(1, Math.round(l.h || 1)),
          minW: isMobile ? 1 : 4,
          minH: 1,
        }))
      );
    },
    [updateLayouts, isMobile]
  );

  return (
    <div ref={containerRef} className="p-4 relative md:p-6">
      <ReactGridLayout
        className="layout"
        layout={gridLayout}
        cols={isMobile ? 1 : 12}
        rowHeight={isMobile ? 32 : 40}
        width={width}
        margin={[16, 16]}
        containerPadding={[0, 0]}
        onLayoutChange={handleLayoutChange}
        draggableHandle=".drag-handle"
        isResizable
        isDraggable
        useCSSTransforms
      >
        {widgets.map((widget) => (
          <div key={widget.id} className="z-10 w-full h-full grid-item-inner">
            <WidgetRenderer setShowEditModal={setShowEditModal} widget={widget} />
          </div>
        ))}
      </ReactGridLayout>

      {/* Desktop-only add widget */}
      <button
        type="button"
        onClick={onAddWidget}
        className={`hidden md:flex absolute top-10 right-2 w-75 h-55 rounded-[28px] border-2 border-dashed ${
          theme === "light"
            ? "bg-[#eaeaed] hover:border-black/50 border-black/25"
            : "hover:border-white/35 hover:bg-[#0E1B2A]/55 border-white/25 bg-[#0E1B2A]/40"
        } backdrop-blur-xl flex-col items-center justify-center text-center transition active:scale-[0.99]`}
      >
        <div
          className={`${
            theme === "light"
              ? "bg-black/10 border border-black/10"
              : "bg-white/10 border border-white/10"
          } w-18 h-18 rounded-full flex items-center justify-center mb-5`}
        >
          <Plus className={`${theme === "light" ? "text-black/80" : "text-white/80"} h-8 w-8`} />
        </div>

        <div className={`${theme === "light" ? "text-black/90" : "text-white/90"} font-semibold text-lg`}>
          Add Widget
        </div>

        <div className={`mt-2 ${theme === "light" ? "text-black/45" : "text-white/45"} text-sm leading-relaxed max-w-55`}>
          Connect to a finance API and <br />
          create a custom widget
        </div>
      </button>

      <EditWidgetModal isOpen={!!showEditModal} onClose={() => setShowEditModal(null)} widget={showEditModal} />
    </div>
  );
}
