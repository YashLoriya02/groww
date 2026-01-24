import { WidgetConfig } from '../../types/widget';
import { WidgetCard } from './WidgetCard';
import { WidgetTable } from './WidgetTable';
import { WidgetChart } from './WidgetChart';
import { Dispatch, SetStateAction } from 'react';

interface WidgetRendererProps {
  widget: WidgetConfig;
  setShowEditModal: Dispatch<SetStateAction<WidgetConfig | null>>;
  isDragging?: boolean;
}

export function WidgetRenderer({ widget, isDragging, setShowEditModal }: WidgetRendererProps) {
  switch (widget.type) {
    case 'table':
      return <WidgetTable setShowEditModal={setShowEditModal} widget={widget} isDragging={isDragging} />;
    case 'chart':
      return <WidgetChart setShowEditModal={setShowEditModal} widget={widget} isDragging={isDragging} />;
    case 'card':
    default:
      return <WidgetCard setShowEditModal={setShowEditModal} widget={widget} isDragging={isDragging} />;
  }
}
