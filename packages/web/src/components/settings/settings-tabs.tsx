'use client';

export type SettingsTab = 'profile' | 'farms' | 'plan' | 'team';

interface SettingsTabsProps {
  activeTab: SettingsTab;
  onTabChange: (tab: SettingsTab) => void;
  showTeamTab?: boolean;
}

const baseTabs: { id: SettingsTab; label: string }[] = [
  { id: 'profile', label: 'Dane osobowe' },
  { id: 'farms', label: 'Gospodarstwa' },
  { id: 'plan', label: 'Plan' },
];

const teamTab: { id: SettingsTab; label: string } = { id: 'team', label: 'Zespół' };

export function SettingsTabs({ activeTab, onTabChange, showTeamTab }: SettingsTabsProps) {
  const tabs = showTeamTab ? [...baseTabs, teamTab] : baseTabs;

  return (
    <div className="flex gap-1 bg-soil-100 rounded-lg p-1">
      {tabs.map((tab) => (
        <button
          key={tab.id}
          onClick={() => onTabChange(tab.id)}
          className={`flex-1 py-2.5 px-4 text-sm font-body font-medium rounded-md transition-all ${
            activeTab === tab.id
              ? 'bg-white text-soil-900 shadow-sm'
              : 'text-soil-500 hover:text-soil-700'
          }`}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
}
