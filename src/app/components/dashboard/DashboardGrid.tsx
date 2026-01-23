import { useMemo, useCallback, useState, useEffect, useRef } from 'react';
import GridLayout from 'react-grid-layout';
import { useDashboardStore } from '../../store/dashboardStore';
import { WidgetRenderer } from '../../components/widgets/WidgetRenderer';
import 'react-grid-layout/css/styles.css';
import 'react-resizable/css/styles.css';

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

export function DashboardGrid() {
  const { widgets, layouts, updateLayouts } = useDashboardStore();
  const containerRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(1200);

  useEffect(() => {
    const updateWidth = () => {
      if (containerRef.current) {
        setWidth(containerRef.current.offsetWidth);
      }
    };

    updateWidth();
    window.addEventListener('resize', updateWidth);
    return () => window.removeEventListener('resize', updateWidth);
  }, []);

  const gridLayout: LayoutItem[] = useMemo(() => {
    return layouts.map((l) => ({
      i: l.i,
      x: l.x,
      y: l.y,
      w: l.w,
      h: l.h,
      minW: l.minW || 2,
      minH: l.minH || 2,
    }));
  }, [layouts]);

  const handleLayoutChange = useCallback(
    (newLayout: LayoutItem[]) => {
      updateLayouts(
        newLayout.map((l) => ({
          i: l.i,
          x: l.x,
          y: l.y,
          w: l.w,
          h: l.h,
          minW: 2,
          minH: 2,
        }))
      );
    },
    [updateLayouts]
  );

  return (
    <div ref={containerRef} className="p-4 md:p-6">
      <ReactGridLayout
        className="layout"
        layout={gridLayout}
        cols={12}
        rowHeight={40}
        width={width}
        margin={[16, 16]}
        containerPadding={[0, 0]}
        onLayoutChange={handleLayoutChange}
        draggableHandle=".drag-handle"
        isResizable={true}
        isDraggable={true}
        useCSSTransforms={true}
      >
        {widgets.map((widget) => (
          <div key={widget.id} className="h-full">
            <WidgetRenderer widget={widget} />
          </div>
        ))}
      </ReactGridLayout>
    </div>
  );
}
