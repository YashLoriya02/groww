import { useState, useMemo, SetStateAction, Dispatch } from "react";
import { motion } from "framer-motion";
import {
  MoreVertical,
  RefreshCw,
  Settings,
  Trash2,
  GripVertical,
  AlertCircle,
  Download,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

import { WidgetConfig } from "../../types/widget";
import { useWidgetData } from "../../../hooks/useWidgetData";
import { useDashboardStore } from "../../store/dashboardStore";
import { Skeleton } from "@/components/ui/skeleton";

import {
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Area,
  AreaChart,
} from "recharts";

import { getValueByPath } from "@/app/utils/getValueByPath";

interface WidgetChartProps {
  widget: WidgetConfig;
  setShowEditModal: Dispatch<SetStateAction<WidgetConfig | null>>;
  isDragging?: boolean;
}

function findFirstArrayDeep(root: any): { path: string; arr: any[] } | null {
  if (!root) return null;

  // direct
  if (Array.isArray(root)) return { path: "", arr: root };

  // BFS queue: [value, path]
  const q: Array<{ v: any; p: string }> = [{ v: root, p: "" }];
  const seen = new Set<any>();

  while (q.length) {
    const { v, p } = q.shift()!;
    if (!v || typeof v !== "object") continue;
    if (seen.has(v)) continue;
    seen.add(v);

    if (Array.isArray(v)) return { path: p, arr: v };

    for (const k of Object.keys(v)) {
      const child = v[k];
      const childPath = p ? `${p}.${k}` : k;

      if (Array.isArray(child)) return { path: childPath, arr: child };
      if (child && typeof child === "object") q.push({ v: child, p: childPath });
    }
  }

  return null;
}

function makeRelativePath(fieldPath: string, arrayPath: string) {
  if (!arrayPath) return fieldPath;
  if (fieldPath === arrayPath) return "";
  if (fieldPath.startsWith(arrayPath + ".")) return fieldPath.slice(arrayPath.length + 1);
  if (fieldPath.startsWith(arrayPath + "[")) return fieldPath.slice(arrayPath.length);
  return fieldPath; // can't relativize
}

export function WidgetChart({ widget, isDragging, setShowEditModal }: WidgetChartProps) {
  const { data, loading, error, lastUpdated, refetch } = useWidgetData(widget);
  const { removeWidget, theme } = useDashboardStore();

  const [showDeleteDialog, setShowDeleteDialog] = useState(false);

  const handleDelete = () => {
    removeWidget(widget.id);
    setShowDeleteDialog(false);
  };

  const exportConfig = async () => {
    const blob = new Blob([JSON.stringify(widget, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${widget.name || "widget"}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const formatLastUpdated = (timestamp: number | null) => {
    if (!timestamp) return "-";
    return new Date(timestamp).toLocaleTimeString();
  };

  const chartData = useMemo(() => {
    if (!data) return [];

    // 1) Try array-based APIs (your current logic)
    const found = findFirstArrayDeep(data);
    if (found?.arr?.length) {
      const arrayPath = found.path;
      const arr = found.arr;

      const numericFields =
        widget.fields?.filter(
          (f) => f.format === "number" || f.format === "currency" || f.format === "percentage"
        ) ?? [];

      const fieldsToUse = numericFields.length ? numericFields : widget.fields ?? [];
      if (!fieldsToUse.length) return [];

      return arr.map((item: any, index: number) => {
        const point: Record<string, any> = { index };

        for (const field of fieldsToUse) {
          const rel = makeRelativePath(field.path, arrayPath);
          let v = rel ? getValueByPath(item, rel) : undefined;
          if (v === undefined) v = getValueByPath(data, field.path);

          const num =
            typeof v === "number"
              ? v
              : typeof v === "string"
                ? Number(v.replace(/,/g, ""))
                : Number(v);

          point[field.label] = Number.isFinite(num) ? num : null;
        }

        return point;
      });
    }

    // 2) ✅ Object-based APIs (like your "rates" object)
    // Try to locate "rates" object (common finance API pattern)
    const ratesObj =
      getValueByPath(data, "data.rates") ||
      getValueByPath(data, "rates") ||
      getValueByPath(data, "data.data.rates"); // fallback if your hook wraps again

    if (ratesObj && typeof ratesObj === "object" && !Array.isArray(ratesObj)) {
      // If user selected fields, chart ONLY those keys
      if (widget.fields?.length) {
        const pts = widget.fields.map((f, idx) => {
          const v = getValueByPath(data, f.path);
          const num =
            typeof v === "number"
              ? v
              : typeof v === "string"
                ? Number(v.replace(/,/g, ""))
                : Number(v);

          return {
            index: idx,
            label: f.label || f.path,
            value: Number.isFinite(num) ? num : null,
          };
        });

        // chart with single series "value"
        return pts.filter((p) => p.value !== null);
      }

      // Otherwise auto-generate points from rates (limit to avoid 1000+ points)
      const entries = Object.entries(ratesObj)
        .slice(0, 60) // keep chart light
        .map(([k, v], idx) => {
          const num =
            typeof v === "number"
              ? v
              : typeof v === "string"
                ? Number(v.replace(/,/g, ""))
                : Number(v);

          return { index: idx, label: k, value: Number.isFinite(num) ? num : null };
        })
        .filter((p) => p.value !== null);

      return entries;
    }

    return [];
  }, [data, widget.fields]);

  const chartColors = [
    "hsl(var(--chart-1))",
    "hsl(var(--chart-2))",
    "hsl(var(--chart-3))",
    "hsl(var(--chart-4))",
    "hsl(var(--chart-5))",
  ];

  const renderChartContent = () => {
    if (loading && !data) {
      return (
        <div className="h-55 flex items-center justify-center">
          <Skeleton className="h-full w-full" />
        </div>
      );
    }

    if (error) {
      return (
        <div className="flex flex-col items-center justify-center h-55 text-muted-foreground">
          <AlertCircle className="w-10 h-10 mb-2 text-destructive/50" />
          <p className="text-sm text-center">{error}</p>
          <Button variant="ghost" size="sm" onClick={refetch} className="mt-2">
            <RefreshCw className="w-4 h-4 mr-2" />
            Retry
          </Button>
        </div>
      );
    }

    if (!data || !widget.fields?.length) {
      return (
        <div className="flex items-center justify-center h-55 text-muted-foreground">
          <p className="text-sm">No chart fields selected</p>
        </div>
      );
    }

    if (!chartData.length) {
      return (
        <div className="flex items-center justify-center h-55 text-muted-foreground">
          <p className="text-sm">No chart data available</p>
        </div>
      );
    }

    // only numeric-ish fields actually plotted
    const numericFields = widget.fields.filter(
      (f) => f.format === "number" || f.format === "currency" || f.format === "percentage"
    );

    const fieldsToChart = numericFields.length ? numericFields : widget.fields;
    const isKeyValueSeries = chartData.length && "label" in chartData[0] && "value" in chartData[0];

    return (
      <div className="h-55 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" strokeOpacity={0.5} />

            <XAxis
              dataKey={isKeyValueSeries ? "label" : "index"}
              tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }}
              axisLine={{ stroke: "hsl(var(--border))" }}
              tickLine={false}
            />

            <YAxis
              tick={{ fontSize: 10, fill: "hsl(var(--muted-foreground))" }}
              axisLine={{ stroke: "hsl(var(--border))" }}
              tickLine={false}
              width={45}
            />

            <Tooltip
              contentStyle={{
                backgroundColor: "hsl(var(--card))",
                border: "1px solid hsl(var(--border))",
                borderRadius: "12px",
                fontSize: "12px",
              }}
              labelStyle={{ color: "hsl(var(--foreground))" }}
            />

            {isKeyValueSeries ? (
              <Area
                type="monotone"
                dataKey="value"
                stroke={chartColors[0]}
                strokeWidth={2}
                fill="transparent"
                connectNulls
              />
            ) : (
              fieldsToChart.map((field, index) => (
                <Area
                  key={field.path}
                  type="monotone"
                  dataKey={field.label}
                  stroke={chartColors[index % chartColors.length]}
                  strokeWidth={2}
                  fill={`url(#gradient-${field.path.replace(/[^\w-]/g, "-")})`}
                  connectNulls
                />
              ))
            )}
          </AreaChart>
        </ResponsiveContainer>
      </div>
    );
  };

  return (
    <>
      <motion.div
        layout
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className={`m-10 w-full h-full ${isDragging ? "opacity-50" : ""}`}
      >
        <Card className={`h-full ${theme == "light" ? "bxsd-light" : "bxsd"} flex flex-col card-hover bg-card/80 bxsd backdrop-blur-sm border-border/50`}>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <div className="flex items-center gap-2 flex-1 min-w-0">
              <div className="drag-handle cursor-grab active:cursor-grabbing p-1 -ml-1 text-muted-foreground hover:text-foreground transition-colors">
                <GripVertical className="w-4 h-4" />
              </div>

              <div className="flex-1 min-w-0">
                <h3 className="font-semibold truncate">{widget.name}</h3>
                <p className="text-xs text-muted-foreground">
                  Last updated: {formatLastUpdated(lastUpdated)}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <Button variant="ghost" size="icon" className="h-8 w-8" onClick={refetch} disabled={loading}>
                <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
              </Button>

              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" className="h-8 w-8">
                    <MoreVertical className="w-4 h-4" />
                  </Button>
                </DropdownMenuTrigger>

                <DropdownMenuContent className="border border-white/10" align="end">
                  <DropdownMenuItem onSelect={() => setShowEditModal(widget)}>
                    <Settings className="w-4 h-4 mr-2" />
                    <span className="mt-0.5">Configure</span>
                  </DropdownMenuItem>

                  <DropdownMenuItem onSelect={exportConfig}>
                    <Download className="w-4 h-4 mr-2" />
                    <span className="mt-0.5">Export JSON</span>
                  </DropdownMenuItem>

                  <DropdownMenuSeparator />

                  <DropdownMenuItem
                    className="text-destructive focus:text-destructive"
                    onSelect={() => setShowDeleteDialog(true)}
                  >
                    <Trash2 className="w-4 h-4 mr-2" />
                    <span className="mt-0.5">Delete</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </CardHeader>

          <CardContent className="overflow-auto flex-1 pt-2">{renderChartContent()}</CardContent>
        </Card>
      </motion.div>

      <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <AlertDialogContent className="w-[90%] border-white/50 rounded-md md:w-full">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Widget</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete "{widget.name}"? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction className='bg-transparent border border-white/15 hover:bg-red-500' onClick={handleDelete}>Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
