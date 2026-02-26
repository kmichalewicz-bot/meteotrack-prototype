'use client';

import { createContext, useContext, useState, useMemo, useCallback, type ReactNode } from 'react';
import { mockFarm, mockFarms, mockSoilResults, mockWeather, mockAlerts, mockPlans, mockFinancials, mockCompliance, mockBenchmarks, mockCopilotMessages, mockCropRotations, mockFieldPartitions } from './mock-data';
import { mockSoilAnalyses } from './mock-data/soil-intelligence';
import { CROP_CATALOG } from './mock-data/crop-catalog';
import { COBOR_VARIETIES } from './mock-data/cobor-varieties';
import type { MockFarm, SoilTestResult, WeatherDay, Alert, FertilizationPlan, FinancialSummary, ComplianceStatus, RegionalBenchmark, CopilotMessage, OperatingMode, MockField, CropRotationEntry, SeasonPlanStatus, CropTypeConfig, SoilAnalysisData, FieldPartition } from './mock-data/types';

interface MockDataState {
  // Farm context
  farms: MockFarm[];
  selectedFarmId: string; // 'all' | farm id
  setSelectedFarmId: (id: string) => void;
  farm: MockFarm; // active farm (first when 'all')
  allFields: (MockField & { farm_id: string })[]; // fields filtered by selection

  // Mode
  operatingMode: OperatingMode;
  setOperatingMode: (mode: OperatingMode) => void;

  // Data
  soilResults: SoilTestResult[];
  weather: WeatherDay[];
  alerts: Alert[];
  plans: FertilizationPlan[];
  financials: FinancialSummary;
  compliance: ComplianceStatus;
  benchmarks: RegionalBenchmark[];
  copilotMessages: CopilotMessage[];
  cropRotations: CropRotationEntry[];
  fieldPartitions: FieldPartition[];
  soilAnalyses: SoilAnalysisData[];
  setCropRotations: React.Dispatch<React.SetStateAction<CropRotationEntry[]>>;
  setFieldPartitions: React.Dispatch<React.SetStateAction<FieldPartition[]>>;

  // Season plan workflow
  seasonPlanStatuses: Record<string, SeasonPlanStatus>;
  setSeasonPlanStatus: (season: string, status: SeasonPlanStatus) => void;

  // Admin
  isSuperAdmin: boolean;
  setIsSuperAdmin: (val: boolean) => void;
  cropCatalogConfig: CropTypeConfig[];
  setCropCatalogConfig: React.Dispatch<React.SetStateAction<CropTypeConfig[]>>;

  // Refresh trigger for re-fetching data after CUD operations
  refreshData: () => void;
  refreshKey: number;
}

const MockDataContext = createContext<MockDataState | null>(null);

function buildInitialCropConfig(): CropTypeConfig[] {
  return CROP_CATALOG.map((c, i) => {
    const coborForCrop = COBOR_VARIETIES.filter((v) => v.crop === c.name);
    return {
      id: `crop-${i + 1}`,
      name: c.name,
      nameKey: c.name.toLowerCase().replace(/\s+/g, '_').replace(/[()]/g, ''),
      group: c.group,
      isWinter: c.isWinter,
      sowingMonthStart: c.sowingMonth,
      sowingMonthEnd: c.isWinter ? c.sowingMonth + 1 : c.sowingMonth + 1,
      harvestMonthStart: c.harvestMonth,
      harvestMonthEnd: c.harvestMonth + 1 > 12 ? 12 : c.harvestMonth + 1,
      isActive: true,
      sortOrder: i + 1,
      varieties: coborForCrop.map((v, vi) => ({
        id: `var-${i + 1}-${vi + 1}`,
        name: v.name,
        breeder: v.breeder,
        yearRegistered: v.yearRecommended,
        isActive: true,
      })),
    };
  });
}

export function MockDataProvider({ children }: { children: ReactNode }) {
  const [operatingMode, setOperatingMode] = useState<OperatingMode>('auto-pilot');
  const [selectedFarmId, setSelectedFarmId] = useState<string>('all');
  const [cropRotations, setCropRotations] = useState<CropRotationEntry[]>(mockCropRotations);
  const [fieldPartitions, setFieldPartitions] = useState<FieldPartition[]>(mockFieldPartitions);
  const [seasonPlanStatuses, setSeasonPlanStatuses] = useState<Record<string, SeasonPlanStatus>>({});
  const [isSuperAdmin, setIsSuperAdmin] = useState(true);
  const [cropCatalogConfig, setCropCatalogConfig] = useState<CropTypeConfig[]>(buildInitialCropConfig);
  const [refreshKey, setRefreshKey] = useState(0);
  const refreshData = useCallback(() => setRefreshKey((k) => k + 1), []);
  const setSeasonPlanStatus = (season: string, status: SeasonPlanStatus) => {
    setSeasonPlanStatuses((prev) => ({ ...prev, [season]: status }));
  };

  const farm = useMemo(() => {
    if (selectedFarmId === 'all') return mockFarm;
    return mockFarms.find(f => f.id === selectedFarmId) ?? mockFarm;
  }, [selectedFarmId]);

  const allFields = useMemo(() => {
    const farms = selectedFarmId === 'all' ? mockFarms : mockFarms.filter(f => f.id === selectedFarmId);
    return farms.flatMap(fm => fm.fields.map(f => ({ ...f, farm_id: f.farm_id || fm.id })));
  }, [selectedFarmId]);

  const value: MockDataState = {
    farms: mockFarms,
    selectedFarmId,
    setSelectedFarmId,
    farm,
    allFields,
    operatingMode,
    setOperatingMode,
    soilResults: mockSoilResults,
    weather: mockWeather,
    alerts: mockAlerts,
    plans: mockPlans,
    financials: mockFinancials,
    compliance: mockCompliance,
    benchmarks: mockBenchmarks,
    copilotMessages: mockCopilotMessages,
    cropRotations,
    fieldPartitions,
    soilAnalyses: mockSoilAnalyses,
    setCropRotations,
    setFieldPartitions,
    seasonPlanStatuses,
    setSeasonPlanStatus,
    isSuperAdmin,
    setIsSuperAdmin,
    cropCatalogConfig,
    setCropCatalogConfig,
    refreshData,
    refreshKey,
  };
  return <MockDataContext.Provider value={value}>{children}</MockDataContext.Provider>;
}

export function useMockData(): MockDataState {
  const context = useContext(MockDataContext);
  if (!context) throw new Error('useMockData must be used within MockDataProvider');
  return context;
}
