import { Dispatch, SetStateAction, useState } from 'react';
import { motion } from 'framer-motion';
import { MoreVertical, RefreshCw, Settings, Trash2, GripVertical, AlertCircle, ArrowUpDown, ChevronLeft, ChevronRight, RotateCcw, Download, Copy } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { WidgetConfig } from '../../types/widget';
import { useWidgetData } from '../../../hooks/useWidgetData';
import { useDashboardStore } from '../../store/dashboardStore';
import { Skeleton } from '@/components/ui/skeleton';
import { getValueByPath } from '@/app/utils/getValueByPath';
import { formatValue } from '@/app/utils/formatValue';
import { EditWidgetModal } from '../dashboard/EditWidgetModal';

interface WidgetTableProps {
  widget: WidgetConfig;
  setShowEditModal: Dispatch<SetStateAction<WidgetConfig | null>>;
  isDragging?: boolean;
}

export function WidgetTable({ widget, isDragging, setShowEditModal }: WidgetTableProps) {
  const { data, loading, error, lastUpdated, refetch } = useWidgetData(widget);
  const { removeWidget, theme } = useDashboardStore();
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortConfig, setSortConfig] = useState<{ key: string; direction: 'asc' | 'desc' } | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 5;

  const handleDelete = () => {
    removeWidget(widget.id);
    setShowDeleteDialog(false);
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

  const formatLastUpdated = (timestamp: number | null) => {
    if (!timestamp) return '-';
    return new Date(timestamp).toLocaleTimeString();
  };

  const getTableData = () => {
    if (!data) return [];

    if (Array.isArray(data)) return data;

    for (const key of Object.keys(data)) {
      if (Array.isArray(data[key])) {
        return data[key];
      }
    }

    return [data];
  };

  const handleSort = (key: string) => {
    setSortConfig((prev) => {
      if (prev?.key === key) {
        return prev.direction === 'asc'
          ? { key, direction: 'desc' }
          : null;
      }
      return { key, direction: 'asc' };
    });
  };

  const renderTableContent = () => {
    if (loading && !data) {
      return (
        <div className="space-y-2">
          {[...Array(3)].map((_, i) => (
            <Skeleton key={i} className="h-12 w-full" />
          ))}
        </div>
      );
    }

    if (error) {
      return (
        <div className="flex flex-col items-center justify-center py-8 text-muted-foreground">
          <AlertCircle className="w-10 h-10 mb-2 text-destructive/50" />
          <p className="text-sm text-center">{error}</p>
          <Button variant="ghost" size="sm" onClick={refetch} className="mt-2">
            <RefreshCw className="w-4 h-4 mr-2" />
            Retry
          </Button>
        </div>
      );
    }

    let tableData = getTableData();

    if (tableData.length === 0 || widget.fields.length === 0) {
      return (
        <div className="flex items-center justify-center py-8 text-muted-foreground">
          <p className="text-sm">No data available</p>
        </div>
      );
    }

    if (searchQuery) {
      tableData = tableData.filter((row: any) =>
        widget.fields.some((field) => {
          const value = getValueByPath(row, field.path);
          return value?.toString().toLowerCase().includes(searchQuery.toLowerCase());
        })
      );
    }

    if (sortConfig) {
      tableData = [...tableData].sort((a: any, b: any) => {
        const aVal = getValueByPath(a, sortConfig.key);
        const bVal = getValueByPath(b, sortConfig.key);

        if (aVal < bVal) return sortConfig.direction === 'asc' ? -1 : 1;
        if (aVal > bVal) return sortConfig.direction === 'asc' ? 1 : -1;
        return 0;
      });
    }

    const totalPages = Math.ceil(tableData.length / itemsPerPage);
    const paginatedData = tableData.slice(
      (currentPage - 1) * itemsPerPage,
      currentPage * itemsPerPage
    );

    return (
      <>
        <div className="rounded-md border border-border overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/50">
                {widget.fields.map((field) => (
                  <TableHead
                    key={field.path}
                    className="cursor-pointer hover:bg-muted/70"
                    onClick={() => handleSort(field.path)}
                  >
                    <div className="flex items-center gap-1">
                      {field.label}
                      <ArrowUpDown className="w-3 h-3" />
                    </div>
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {paginatedData.map((row: any, idx: number) => (
                <TableRow key={idx} className="hover:bg-muted/30">
                  {widget.fields.map((field) => {
                    const value = getValueByPath(row, field.path);
                    const formattedValue = formatValue(value, field.format, {
                      currencySymbol: field.currencySymbol,
                      decimals: field.decimals,
                    });
                    return (
                      <TableCell key={field.path} className="font-mono text-sm">
                        {!isNaN(parseFloat(formattedValue)) ? parseFloat(formattedValue).toFixed(5) : formattedValue}
                      </TableCell>
                    );
                  })}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>

        {totalPages > 1 && (
          <div className="flex items-center justify-between mt-3">
            <span className="text-xs text-muted-foreground">
              Page {currentPage} of {totalPages}
            </span>
            <div className="flex gap-1">
              <Button
                variant="outline"
                size="icon"
                className="h-7 w-7"
                disabled={currentPage === 1}
                onClick={() => setCurrentPage((p) => p - 1)}
              >
                <ChevronLeft className="w-3 h-3" />
              </Button>
              <Button
                variant="outline"
                size="icon"
                className="h-7 w-7"
                disabled={currentPage === totalPages}
                onClick={() => setCurrentPage((p) => p + 1)}
              >
                <ChevronRight className="w-3 h-3" />
              </Button>
            </div>
          </div>
        )}
      </>
    );
  };

  return (
    <>
      <motion.div
        layout
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        exit={{ opacity: 0, scale: 0.95 }}
        className={`w-full h-full ${isDragging ? 'opacity-50' : ''}`}
      >
        <Card className={`h-full ${theme == "light" ? "bxsd-light" : "bxsd"} flex flex-col card-hover bg-card/80 backdrop-blur-sm border-border/50`}>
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
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8"
                onClick={refetch}
                disabled={loading}
              >
                <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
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

          <CardContent className="flex-1 pt-2 overflow-auto space-y-3">
            <Input
              placeholder="Search..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="h-8 text-sm"
            />
            {renderTableContent()}
          </CardContent>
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
