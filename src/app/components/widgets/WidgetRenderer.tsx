import { WidgetConfig } from '../../types/widget';
import { WidgetCard } from './WidgetCard';
import { WidgetTable } from './WidgetTable';
import { WidgetChart } from './WidgetChart';

interface WidgetRendererProps {
  widget: WidgetConfig;
  isDragging?: boolean;
}

export function WidgetRenderer({ widget, isDragging }: WidgetRendererProps) {
  switch (widget.type) {
    case 'table':
      return <WidgetTable widget={widget} isDragging={isDragging} />;
    case 'chart':
      return <WidgetChart widget={widget} isDragging={isDragging} />;
    case 'card':
    default:
      return <WidgetCard widget={widget} isDragging={isDragging} />;
  }
}
