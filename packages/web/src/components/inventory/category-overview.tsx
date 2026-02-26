'use client';

import { Card } from '@/components/ui/card';

interface CategoryCardProps {
  label: string;
  icon: React.ReactNode;
  productsCount: number;
  totalValue: number;
  lowStockCount: number;
  onClick?: () => void;
}

function CategoryCard({ label, icon, productsCount, totalValue, lowStockCount, onClick }: CategoryCardProps) {
  return (
    <Card hover className="animate-fade-in-up" onClick={onClick}>
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-soil-50 flex items-center justify-center text-soil-600">
            {icon}
          </div>
          <div>
            <p className="font-display text-sm font-semibold text-soil-900">{label}</p>
            <p className="font-body text-xs text-soil-500">{productsCount} produktow</p>
          </div>
        </div>
        {lowStockCount > 0 ? (
          <span className="inline-flex items-center text-xs font-medium px-2 py-0.5 rounded-full bg-red-50 text-red-700 border border-red-200">
            {lowStockCount} niski
          </span>
        ) : (
          <span className="inline-flex items-center text-xs font-medium px-2 py-0.5 rounded-full bg-field-100 text-field-800 border border-field-200">
            OK
          </span>
        )}
      </div>
      <div className="mt-3 pt-3 border-t border-soil-100">
        <span className="font-mono text-lg font-semibold text-soil-900 tabular-nums">
          {totalValue.toLocaleString('pl-PL')}
        </span>
        <span className="text-sm text-soil-500 ml-1">PLN</span>
      </div>
    </Card>
  );
}

const FertilizerIcon = () => (
  <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
    <path d="M10 2C6.5 6 5 9.5 5 13c0 2.8 2.2 5 5 5s5-2.2 5-5c0-3.5-1.5-7-5-11z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
    <path d="M10 9v5M8 12h4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
  </svg>
);

const PPPIcon = () => (
  <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
    <path d="M10 2L3 6V10C3 14.4 6 18.4 10 19C14 18.4 17 14.4 17 10V6L10 2Z" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
    <path d="M7 10L9 12L13 8" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const SeedIcon = () => (
  <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
    <path d="M10 18V10M10 10C10 6 7 3 3 3C3 7 6 10 10 10ZM10 10C10 6 13 3 17 3C17 7 14 10 10 10Z" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const FuelIcon = () => (
  <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
    <rect x="3" y="4" width="10" height="14" rx="1.5" stroke="currentColor" strokeWidth="1.4" />
    <path d="M6 4V2H10V4" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
    <path d="M13 8L15.5 6V14C15.5 15.1 16.4 16 17.5 16V16" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
    <rect x="5" y="7" width="6" height="3" rx="0.5" stroke="currentColor" strokeWidth="1.2" />
  </svg>
);

const categoryIcons: Record<string, React.ReactNode> = {
  fertilizer: <FertilizerIcon />,
  ppp: <PPPIcon />,
  seed: <SeedIcon />,
  fuel: <FuelIcon />,
};

interface CategoryOverviewProps {
  summaries: { category: string; label: string; products_count: number; total_value: number; low_stock_count: number }[];
  onCategoryClick?: (category: string) => void;
}

export function CategoryOverview({ summaries, onCategoryClick }: CategoryOverviewProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {summaries.map((s) => (
        <CategoryCard
          key={s.category}
          label={s.label}
          icon={categoryIcons[s.category] ?? categoryIcons.fertilizer}
          productsCount={s.products_count}
          totalValue={s.total_value}
          lowStockCount={s.low_stock_count}
          onClick={() => onCategoryClick?.(s.category)}
        />
      ))}
    </div>
  );
}
