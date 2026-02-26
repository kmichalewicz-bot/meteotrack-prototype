'use client';

import { SeasonalActionCard } from '@/components/dashboard/seasonal-action-card';
import { WeatherWidget } from '@/components/dashboard/weather-widget';
import { AlertWidget } from '@/components/dashboard/alert-widget';
import { SavingsWidget } from '@/components/dashboard/savings-widget';
import { QuickActionsWidget } from '@/components/dashboard/quick-actions-widget';
import { ComplianceWidget } from '@/components/dashboard/compliance-widget';
import { SoilHealthWidget } from '@/components/dashboard/soil-health-widget';
import { FieldOverviewWidget } from '@/components/dashboard/field-overview-widget';
import { PlanStatusWidget } from '@/components/dashboard/plan-status-widget';
import { SeasonalInsightWidget } from '@/components/dashboard/seasonal-insight-widget';
import { BenchmarkWidget } from '@/components/dashboard/benchmark-widget';
import { useMockData } from '@/lib/mock-data-context';

export default function DashboardPage() {
  const { farm } = useMockData();

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="font-display text-2xl font-bold text-soil-900">
          Dzien dobry, {farm.owner_name ?? 'Janie'}
        </h1>
        <p className="font-body text-sm text-soil-500 mt-1">
          Twoje gospodarstwo w jednym miejscu. Luty 2026.
        </p>
      </div>

      {/* Row 1: Seasonal Action Card (full width) */}
      <SeasonalActionCard />

      {/* Row 2: Weather + Alerts + Savings (3 columns) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <WeatherWidget />
        <AlertWidget />
        <SavingsWidget />
      </div>

      {/* Row 3: Soil Health (2 cols) + Quick Actions (1 col) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="md:col-span-2">
          <SoilHealthWidget />
        </div>
        <QuickActionsWidget />
      </div>

      {/* Row 4: Field Overview (2 cols) + Plan Status (1 col) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="md:col-span-2">
          <FieldOverviewWidget />
        </div>
        <PlanStatusWidget />
      </div>

      {/* Row 5: Seasonal Insight + Benchmark + Compliance (3 columns) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <SeasonalInsightWidget />
        <BenchmarkWidget />
        <ComplianceWidget />
      </div>
    </div>
  );
}
