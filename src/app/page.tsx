"use client"

import { useState, useEffect } from 'react';
import { useDashboardStore } from './store/dashboardStore';
import { Header } from './components/dashboard/Header';
import { EmptyState } from './components/dashboard/EmptyState';
import { DashboardGrid } from './components/dashboard/DashboardGrid';
import { AddWidgetModal } from './components/dashboard/AddWidgetModal';

const Dashboard = () => {
  const { widgets, theme } = useDashboardStore();
  const [isAddWidgetOpen, setIsAddWidgetOpen] = useState(false);

  // Apply theme on mount
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
  }, [theme]);

  return (
    <div className="min-h-screen bg-background">
      <Header onAddWidget={() => setIsAddWidgetOpen(true)} />

      <main className="container mx-auto">
        {widgets.length === 0 ? (
          <EmptyState onAddWidget={() => setIsAddWidgetOpen(true)} />
        ) : (
          <DashboardGrid onAddWidget={() => setIsAddWidgetOpen(true)} />
        )}
      </main>

      <AddWidgetModal
        isOpen={isAddWidgetOpen}
        onClose={() => setIsAddWidgetOpen(false)}
      />
    </div>
  );
};

export default Dashboard;
