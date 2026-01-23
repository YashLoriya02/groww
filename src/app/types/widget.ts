export type WidgetType = 'card' | 'table' | 'chart';
export type ChartType = 'line' | 'candlestick';
export type CardType = 'watchlist' | 'gainers' | 'performance' | 'financial' | 'custom';

export interface FieldMapping {
  path: string;
  label: string;
  format?: 'currency' | 'percentage' | 'number' | 'text' | 'date';
  currencySymbol?: string;
  decimals?: number;
}

export interface WidgetConfig {
  id: string;
  name: string;
  description?: string;
  type: WidgetType;
  chartType?: ChartType;
  cardType?: CardType;
  apiUrl: string;
  apiKey?: string;
  refreshInterval: number;
  fields: FieldMapping[];
  createdAt: number;
  updatedAt: number;
}

export interface WidgetLayout {
  i: string;
  x: number;
  y: number;
  w: number;
  h: number;
  minW?: number;
  minH?: number;
  maxW?: number;
  maxH?: number;
}

export interface WidgetData {
  data: any;
  loading: boolean;
  error: string | null;
  lastUpdated: number | null;
}

export interface DashboardState {
  widgets: WidgetConfig[];
  layouts: WidgetLayout[];
  widgetData: Record<string, WidgetData>;
  theme: 'light' | 'dark';
}

export interface JsonField {
  path: string;
  type: string;
  value: any;
  isArray: boolean;
  arrayLength?: number;
  children?: JsonField[];
}
