"use client"

import { motion } from 'framer-motion';
import { LayoutGrid, TrendingUp, PieChart, Zap } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface EmptyStateProps {
  onAddWidget: () => void;
}

export function EmptyState({ onAddWidget }: EmptyStateProps) {
  const features = [
    {
      icon: TrendingUp,
      title: 'Real-time Data',
      description: 'Connect to any finance API and display live market data',
    },
    {
      icon: PieChart,
      title: 'Custom Visualizations',
      description: 'Choose from tables, cards, and charts to display your data',
    },
    {
      icon: Zap,
      title: 'Auto-refresh',
      description: 'Set custom refresh intervals for each widget',
    },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="flex flex-col items-center justify-center min-h-[60vh] px-4"
    >
      <div className="relative mt-10 mb-8">
        <div className="w-24 h-24 rounded-2xl bg-linear-to-br from-primary/20 to-accent/20 flex items-center justify-center animate-pulse-glow">
          <LayoutGrid className="w-12 h-12 text-primary" />
        </div>
      </div>

      <h2 className="text-2xl md:text-3xl font-bold text-center mb-3">
        Build Your Finance Dashboard
      </h2>
      <p className="text-muted-foreground text-center max-w-md mb-8">
        Create custom widgets by connecting to any finance API. Track stocks, crypto, 
        forex, and more with real-time updates.
      </p>

      <Button
        size="lg"
        className="gap-2 mb-12"
        onClick={onAddWidget}
      >
        <LayoutGrid className="w-5 h-5" />
        Add Your First Widget
      </Button>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-3xl">
        {features.map((feature, index) => (
          <motion.div
            key={feature.title}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 * (index + 1) }}
            className="flex flex-col items-center text-center p-4 rounded-xl bg-card/50 border border-border/50"
          >
            <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center mb-3">
              <feature.icon className="w-6 h-6 text-primary" />
            </div>
            <h3 className="font-semibold mb-1">{feature.title}</h3>
            <p className="text-sm text-muted-foreground">{feature.description}</p>
          </motion.div>
        ))}
      </div>
    </motion.div>
  );
}
