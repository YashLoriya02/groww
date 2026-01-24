import { useEffect, useCallback, useRef } from 'react';
import { useDashboardStore } from '../app/store/dashboardStore';
import { WidgetConfig } from '../app/types/widget';
import { fetchWidgetData } from '../app/utils/fetchWidgetData';

export function useWidgetData(widget: WidgetConfig) {
  const { setWidgetData, setWidgetLoading, setWidgetError, widgetData } = useDashboardStore();
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  
  const fetchData = useCallback(async () => {
    setWidgetLoading(widget.id, true);
    
    const result = await fetchWidgetData(widget.apiUrl, widget.apiKey);
    
    if (result.error) {
      setWidgetError(widget.id, result.error);
    } else {
      setWidgetData(widget.id, {
        data: result.data,
        loading: false,
        error: null,
        lastUpdated: Date.now(),
      });
    }
  }, [widget.id, widget.apiUrl, widget.apiKey, setWidgetData, setWidgetLoading, setWidgetError]);
  
  useEffect(() => {
    fetchData();
    
    if (widget.refreshInterval > 0) {
      intervalRef.current = setInterval(fetchData, widget.refreshInterval * 1000);
    }
    
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, [fetchData, widget.refreshInterval]);
  
  const data = widgetData[widget.id];
  
  return {
    data: data?.data,
    loading: data?.loading ?? true,
    error: data?.error,
    lastUpdated: data?.lastUpdated,
    refetch: fetchData,
  };
}

export function useAllWidgetsData() {
  const { widgets } = useDashboardStore();
  
  useEffect(() => {
  }, [widgets]);
}
