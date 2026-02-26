'use client';

import { useView } from '@/lib/view-context';

export function ViewSwitcher() {
  const { activeView, setActiveView, availableViews, canSwitchViews } = useView();

  if (!canSwitchViews) return null;

  return (
    <div className="flex items-center bg-soil-100 rounded-full p-0.5 gap-0.5">
      {availableViews.map((view) => (
        <button
          key={view.id}
          onClick={() => setActiveView(view.id)}
          className={`px-2.5 py-1 rounded-full text-xs font-medium transition-all duration-300 ${
            activeView === view.id
              ? `${view.color} text-white shadow-sm`
              : 'text-soil-600 hover:text-soil-800'
          }`}
        >
          {view.labelShort}
        </button>
      ))}
    </div>
  );
}
