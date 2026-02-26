'use client';

export type DataSource = 'backend' | 'demo';

interface DataSourceBadgeProps {
  source: DataSource;
  loading: boolean;
}

export function DataSourceBadge({ source, loading }: DataSourceBadgeProps) {
  if (loading) {
    return (
      <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-body font-medium bg-soil-100 text-soil-400 animate-pulse">
        <span className="w-1.5 h-1.5 rounded-full bg-soil-300" />
        Ladowanie...
      </span>
    );
  }

  if (source === 'backend') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-body font-medium bg-field-100 text-field-700">
        <span className="w-1.5 h-1.5 rounded-full bg-field-500" />
        Backend live
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-body font-medium bg-harvest-100 text-harvest-700">
      <span className="w-1.5 h-1.5 rounded-full bg-harvest-500" />
      Dane demo
    </span>
  );
}
