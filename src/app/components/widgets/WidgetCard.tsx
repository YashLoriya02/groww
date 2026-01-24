import { motion } from "framer-motion";
import {
  AlertCircle,
  Download,
  GripVertical,
  MoreVertical,
  RefreshCw,
  Settings,
  Trash2,
} from "lucide-react";
import { Dispatch, SetStateAction, useState } from "react";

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
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

import { formatValue } from "@/app/utils/formatValue";
import { getValueByPath } from "@/app/utils/getValueByPath";
import { Skeleton } from "@/components/ui/skeleton";
import { useWidgetData } from "../../../hooks/useWidgetData";
import { useDashboardStore } from "../../store/dashboardStore";
import { WidgetConfig } from "../../types/widget";

interface WidgetCardProps {
  widget: WidgetConfig;
  setShowEditModal: Dispatch<SetStateAction<WidgetConfig | null>>;
  isDragging?: boolean;
}

export function WidgetCard({ widget, isDragging, setShowEditModal }: WidgetCardProps) {
  const { data, loading, error, lastUpdated, refetch } = useWidgetData(widget);
  const { removeWidget, theme } = useDashboardStore();

  const [showDeleteDialog, setShowDeleteDialog] = useState(false);

  const handleDelete = () => {
    removeWidget(widget.id);
    setShowDeleteDialog(false);
  };

  const formatLastUpdated = (timestamp: number | null) => {
    if (!timestamp) return "-";
    return new Date(timestamp).toLocaleTimeString();
  };

  const exportConfig = async () => {
    const blob = new Blob([JSON.stringify(widget, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${widget.name || "widget"}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const renderCardContent = () => {
    if (loading && !data) {
      return (
        <div className="space-y-3">
          <Skeleton className="h-8 w-3/4" />
          <Skeleton className="h-4 w-1/2" />
          <Skeleton className="h-4 w-2/3" />
        </div>
      );
    }

    if (error) {
      return (
        <div className="flex flex-col items-center justify-center py-6 text-muted-foreground">
          <AlertCircle className="w-10 h-10 mb-2 text-destructive/50" />
          <p className="text-sm text-center">{error}</p>
          <Button variant="ghost" size="sm" onClick={refetch} className="mt-2">
            <RefreshCw className="w-4 h-4 mr-2" />
            Retry
          </Button>
        </div>
      );
    }

    if (!data || widget.fields.length === 0) {
      return (
        <div className="flex items-center justify-center py-6 text-muted-foreground">
          <p className="text-sm">No data available</p>
        </div>
      );
    }

    return (
      <div className="space-y-3">
        {widget.fields.map((field) => {
          const value = getValueByPath(data, field.path);
          const formattedValue = formatValue(value, field.format, {
            currencySymbol: field.currencySymbol,
            decimals: field.decimals,
          });

          return (
            <div key={field.path} className="flex justify-between items-center">
              <span className="text-sm text-muted-foreground">{field.label}</span>
              <span className="font-mono font-medium text-foreground">
                {!isNaN(parseFloat(formattedValue)) ? parseFloat(formattedValue).toFixed(5) : formattedValue}
              </span>
            </div>
          );
        })}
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
        className={`mx-10 w-full h-full ${isDragging ? "opacity-50" : ""}`}
      >
        <Card className={`${theme == "light" ? "bxsd-light" : "bxsd"} h-full flex flex-col card-hover bg-card/80 backdrop-blur-sm border-border/50`}>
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

          <CardContent className="flex-1 overflow-auto pt-2">{renderCardContent()}</CardContent>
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
