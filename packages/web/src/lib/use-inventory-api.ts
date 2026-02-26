'use client';

import { useState, useEffect, useCallback } from 'react';
import { useMockData } from './mock-data-context';
import {
  callGetInventory,
  callGetStockMovements,
  callGetStorageLocations,
  callGetRefuelings,
  callAddStock,
  callRemoveStock,
  callLogRefueling,
  callGetInvoices,
  callCreateFuelTank,
  callUpdateFuelTank,
  callArchiveFuelTank,
  callRestoreFuelTank,
  callGetFuelTankHistory,
  callUpdateStorageLocation,
  callArchiveStorageLocation,
  callUpdateInventoryItem,
} from './firebase-callable';
import {
  mockInventoryItems,
  mockStockMovements,
  mockStorageLocations,
  mockFuelTanks,
  mockRefuelings,
  mockCategorySummaries,
  mockInventoryAlerts,
} from './mock-data/inventory';
import type {
  InventoryItem,
  StockMovement,
  StorageLocation,
  FuelTank,
  Refueling,
  CategorySummary,
  InventoryAlert,
  ConfigRevision,
} from './mock-data/types';
import type { DataSource } from '@/components/inventory/data-source-badge';

// ---------------------------------------------------------------------------
// Dashboard hook — loads everything for the overview page
// ---------------------------------------------------------------------------

interface InventoryDashboardData {
  items: InventoryItem[];
  recentMovements: StockMovement[];
  storageLocations: StorageLocation[];
  categorySummaries: CategorySummary[];
  alerts: InventoryAlert[];
}

export function useInventoryDashboard() {
  const { selectedFarmId } = useMockData();
  const farmId = selectedFarmId === 'all' ? 'farm-001' : selectedFarmId;
  const [data, setData] = useState<InventoryDashboardData>({
    items: [], recentMovements: [], storageLocations: [], categorySummaries: [], alerts: [],
  });
  const [loading, setLoading] = useState(true);
  const [source, setSource] = useState<DataSource>('demo');

  const fetch = useCallback(async () => {
    setLoading(true);
    try {
      const result = await callGetInventory({ farm_id: farmId });
      const d = result.data;
      setData({
        items: d.items as InventoryItem[],
        recentMovements: d.recentMovements as StockMovement[],
        storageLocations: d.storageLocations as StorageLocation[],
        categorySummaries: d.categorySummaries as CategorySummary[],
        alerts: d.alerts as InventoryAlert[],
      });
      setSource('backend');
    } catch {
      setData({
        items: mockInventoryItems,
        recentMovements: mockStockMovements.slice(0, 5),
        storageLocations: mockStorageLocations,
        categorySummaries: mockCategorySummaries,
        alerts: mockInventoryAlerts,
      });
      setSource('demo');
    } finally {
      setLoading(false);
    }
  }, [farmId]);

  useEffect(() => { fetch(); }, [fetch]);

  return { data, loading, source, refetch: fetch };
}

// ---------------------------------------------------------------------------
// Movements hook
// ---------------------------------------------------------------------------

export function useStockMovements(filters?: { direction?: string; category?: string }) {
  const { selectedFarmId } = useMockData();
  const farmId = selectedFarmId === 'all' ? 'farm-001' : selectedFarmId;
  const [movements, setMovements] = useState<StockMovement[]>([]);
  const [loading, setLoading] = useState(true);
  const [source, setSource] = useState<DataSource>('demo');

  const fetch = useCallback(async () => {
    setLoading(true);
    try {
      const result = await callGetStockMovements({
        farm_id: farmId,
        limit: 50,
        direction: filters?.direction,
        category: filters?.category,
      });
      setMovements(result.data.movements as StockMovement[]);
      setSource('backend');
    } catch {
      let filtered = mockStockMovements;
      if (filters?.direction && filters.direction !== 'all') {
        filtered = filtered.filter(m => m.direction === filters.direction);
      }
      if (filters?.category && filters.category !== 'all') {
        filtered = filtered.filter(m => m.category === filters.category);
      }
      setMovements(filtered);
      setSource('demo');
    } finally {
      setLoading(false);
    }
  }, [farmId, filters?.direction, filters?.category]);

  useEffect(() => { fetch(); }, [fetch]);

  return { movements, loading, source, refetch: fetch };
}

// ---------------------------------------------------------------------------
// Storage locations hook
// ---------------------------------------------------------------------------

export function useStorageLocations() {
  const { selectedFarmId } = useMockData();
  const farmId = selectedFarmId === 'all' ? 'farm-001' : selectedFarmId;
  const [locations, setLocations] = useState<StorageLocation[]>([]);
  const [loading, setLoading] = useState(true);
  const [source, setSource] = useState<DataSource>('demo');

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        const result = await callGetStorageLocations({ farm_id: farmId });
        if (!cancelled) {
          setLocations(result.data.locations as StorageLocation[]);
          setSource('backend');
        }
      } catch {
        if (!cancelled) {
          setLocations(mockStorageLocations);
          setSource('demo');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [farmId]);

  return { locations, loading, source };
}

// ---------------------------------------------------------------------------
// Fuel hook — tanks + refuelings
// ---------------------------------------------------------------------------

interface FuelData {
  tanks: FuelTank[];
  refuelings: Refueling[];
}

export function useFuelData() {
  const { selectedFarmId } = useMockData();
  const farmId = selectedFarmId === 'all' ? 'farm-001' : selectedFarmId;
  const [data, setData] = useState<FuelData>({ tanks: [], refuelings: [] });
  const [loading, setLoading] = useState(true);
  const [source, setSource] = useState<DataSource>('demo');

  const fetch = useCallback(async () => {
    setLoading(true);
    try {
      const [locsRes, refRes] = await Promise.all([
        callGetStorageLocations({ farm_id: farmId }),
        callGetRefuelings({ farm_id: farmId, limit: 20 }),
      ]);
      // Backend returns tanks as part of storage locations with fuel_type
      const allLocs = locsRes.data.locations as (StorageLocation & Partial<FuelTank>)[];
      const tanks = allLocs.filter((l): l is FuelTank & StorageLocation => 'fuel_type' in l && !!l.fuel_type);
      setData({ tanks, refuelings: refRes.data.refuelings as Refueling[] });
      setSource('backend');
    } catch {
      setData({ tanks: mockFuelTanks, refuelings: mockRefuelings });
      setSource('demo');
    } finally {
      setLoading(false);
    }
  }, [farmId]);

  useEffect(() => { fetch(); }, [fetch]);

  return { data, loading, source, refetch: fetch };
}

// ---------------------------------------------------------------------------
// Mutation hooks
// ---------------------------------------------------------------------------

export function useAddStock() {
  const { selectedFarmId } = useMockData();
  const farmId = selectedFarmId === 'all' ? 'farm-001' : selectedFarmId;
  const [submitting, setSubmitting] = useState(false);

  const execute = async (input: {
    product_name: string;
    category: string;
    quantity: number;
    unit: string;
    unit_cost: number;
    storage_location_id?: string;
    supplier_name?: string;
    batch_number?: string;
    expiry_date?: string;
    notes?: string;
  }) => {
    setSubmitting(true);
    try {
      const result = await callAddStock({ farm_id: farmId, ...input });
      return { success: true as const, data: result.data };
    } catch (err) {
      return { success: false as const, error: err instanceof Error ? err.message : 'Blad zapisu' };
    } finally {
      setSubmitting(false);
    }
  };

  return { execute, submitting };
}

export function useRemoveStock() {
  const { selectedFarmId } = useMockData();
  const farmId = selectedFarmId === 'all' ? 'farm-001' : selectedFarmId;
  const [submitting, setSubmitting] = useState(false);

  const execute = async (input: {
    inventory_item_id: string;
    quantity: number;
    reason_type?: string;
    field_id?: string;
    notes?: string;
  }) => {
    setSubmitting(true);
    try {
      const result = await callRemoveStock({ farm_id: farmId, ...input });
      return { success: true as const, data: result.data };
    } catch (err) {
      return { success: false as const, error: err instanceof Error ? err.message : 'Blad zapisu' };
    } finally {
      setSubmitting(false);
    }
  };

  return { execute, submitting };
}

export function useLogRefueling() {
  const { selectedFarmId } = useMockData();
  const farmId = selectedFarmId === 'all' ? 'farm-001' : selectedFarmId;
  const [submitting, setSubmitting] = useState(false);

  const execute = async (input: {
    tank_id: string;
    equipment_name?: string;
    quantity_liters: number;
    meter_reading?: number;
    meter_unit?: string;
    notes?: string;
  }) => {
    setSubmitting(true);
    try {
      const result = await callLogRefueling({ farm_id: farmId, ...input });
      return { success: true as const, data: result.data };
    } catch (err) {
      return { success: false as const, error: err instanceof Error ? err.message : 'Blad zapisu' };
    } finally {
      setSubmitting(false);
    }
  };

  return { execute, submitting };
}

// ---------------------------------------------------------------------------
// Invoices hook
// ---------------------------------------------------------------------------

export function useInvoices(statusFilter?: string) {
  const { selectedFarmId } = useMockData();
  const farmId = selectedFarmId === 'all' ? 'farm-001' : selectedFarmId;
  const [invoices, setInvoices] = useState<unknown[]>([]);
  const [loading, setLoading] = useState(true);
  const [source, setSource] = useState<DataSource>('demo');

  const fetch = useCallback(async () => {
    setLoading(true);
    try {
      const result = await callGetInvoices({ farm_id: farmId, status: statusFilter });
      setInvoices(result.data.invoices);
      setSource('backend');
    } catch {
      // Fallback to mock data
      const { mockInvoiceImports } = await import('./mock-data/inventory');
      let filtered = mockInvoiceImports;
      if (statusFilter && statusFilter !== 'all') {
        filtered = filtered.filter((i) => i.status === statusFilter);
      }
      setInvoices(filtered as unknown[]);
      setSource('demo');
    } finally {
      setLoading(false);
    }
  }, [farmId, statusFilter]);

  useEffect(() => { fetch(); }, [fetch]);

  return { invoices, loading, source, refetch: fetch };
}

// ---------------------------------------------------------------------------
// Create fuel tank hook
// ---------------------------------------------------------------------------

export function useCreateFuelTank() {
  const { selectedFarmId } = useMockData();
  const farmId = selectedFarmId === 'all' ? 'farm-001' : selectedFarmId;
  const [submitting, setSubmitting] = useState(false);

  const execute = async (input: {
    name: string;
    fuel_type: string;
    capacity_liters: number;
    current_level_liters?: number;
    low_level_threshold_pct?: number;
    cost_per_liter?: number;
  }) => {
    setSubmitting(true);
    try {
      const result = await callCreateFuelTank({ farm_id: farmId, ...input });
      return { success: true as const, data: result.data };
    } catch (err) {
      return { success: false as const, error: err instanceof Error ? err.message : 'Blad zapisu' };
    } finally {
      setSubmitting(false);
    }
  };

  return { execute, submitting };
}

// ---------------------------------------------------------------------------
// Update fuel tank hook
// ---------------------------------------------------------------------------

export function useUpdateFuelTank() {
  const { selectedFarmId } = useMockData();
  const farmId = selectedFarmId === 'all' ? 'farm-001' : selectedFarmId;
  const [submitting, setSubmitting] = useState(false);

  const execute = async (input: {
    tank_id: string;
    name?: string;
    fuel_type?: string;
    capacity_liters?: number;
    low_level_threshold_pct?: number;
    cost_per_liter?: number;
    change_summary?: string;
  }) => {
    setSubmitting(true);
    try {
      const result = await callUpdateFuelTank({ farm_id: farmId, ...input });
      return { success: true as const, data: result.data };
    } catch (err) {
      return { success: false as const, error: err instanceof Error ? err.message : 'Blad zapisu' };
    } finally {
      setSubmitting(false);
    }
  };

  return { execute, submitting };
}

// ---------------------------------------------------------------------------
// Archive fuel tank hook
// ---------------------------------------------------------------------------

export function useArchiveFuelTank() {
  const { selectedFarmId } = useMockData();
  const farmId = selectedFarmId === 'all' ? 'farm-001' : selectedFarmId;
  const [submitting, setSubmitting] = useState(false);

  const execute = async (input: { tank_id: string; reason?: string }) => {
    setSubmitting(true);
    try {
      const result = await callArchiveFuelTank({ farm_id: farmId, ...input });
      return { success: true as const, data: result.data };
    } catch (err) {
      return { success: false as const, error: err instanceof Error ? err.message : 'Blad zapisu' };
    } finally {
      setSubmitting(false);
    }
  };

  return { execute, submitting };
}

// ---------------------------------------------------------------------------
// Restore fuel tank hook
// ---------------------------------------------------------------------------

export function useRestoreFuelTank() {
  const { selectedFarmId } = useMockData();
  const farmId = selectedFarmId === 'all' ? 'farm-001' : selectedFarmId;
  const [submitting, setSubmitting] = useState(false);

  const execute = async (input: { tank_id: string; target_version?: number }) => {
    setSubmitting(true);
    try {
      const result = await callRestoreFuelTank({ farm_id: farmId, ...input });
      return { success: true as const, data: result.data };
    } catch (err) {
      return { success: false as const, error: err instanceof Error ? err.message : 'Blad zapisu' };
    } finally {
      setSubmitting(false);
    }
  };

  return { execute, submitting };
}

// ---------------------------------------------------------------------------
// Fuel tank history hook
// ---------------------------------------------------------------------------

export function useFuelTankHistory(tankId: string | null) {
  const { selectedFarmId } = useMockData();
  const farmId = selectedFarmId === 'all' ? 'farm-001' : selectedFarmId;
  const [revisions, setRevisions] = useState<ConfigRevision[]>([]);
  const [loading, setLoading] = useState(false);

  const fetch = useCallback(async () => {
    if (!tankId) return;
    setLoading(true);
    try {
      const result = await callGetFuelTankHistory({ farm_id: farmId, tank_id: tankId });
      setRevisions(result.data.revisions as ConfigRevision[]);
    } catch {
      setRevisions([]);
    } finally {
      setLoading(false);
    }
  }, [farmId, tankId]);

  useEffect(() => { fetch(); }, [fetch]);

  return { revisions, loading, refetch: fetch };
}

// ---------------------------------------------------------------------------
// Update storage location hook
// ---------------------------------------------------------------------------

export function useUpdateStorageLocation() {
  const { selectedFarmId } = useMockData();
  const farmId = selectedFarmId === 'all' ? 'farm-001' : selectedFarmId;
  const [submitting, setSubmitting] = useState(false);

  const execute = async (input: {
    location_id: string;
    name?: string;
    type?: string;
    capacity_info?: string;
    notes?: string;
    change_summary?: string;
  }) => {
    setSubmitting(true);
    try {
      const result = await callUpdateStorageLocation({ farm_id: farmId, ...input });
      return { success: true as const, data: result.data };
    } catch (err) {
      return { success: false as const, error: err instanceof Error ? err.message : 'Blad zapisu' };
    } finally {
      setSubmitting(false);
    }
  };

  return { execute, submitting };
}

// ---------------------------------------------------------------------------
// Archive storage location hook
// ---------------------------------------------------------------------------

export function useArchiveStorageLocation() {
  const { selectedFarmId } = useMockData();
  const farmId = selectedFarmId === 'all' ? 'farm-001' : selectedFarmId;
  const [submitting, setSubmitting] = useState(false);

  const execute = async (input: { location_id: string; reason?: string }) => {
    setSubmitting(true);
    try {
      const result = await callArchiveStorageLocation({ farm_id: farmId, ...input });
      return { success: true as const, data: result.data };
    } catch (err) {
      return { success: false as const, error: err instanceof Error ? err.message : 'Blad zapisu' };
    } finally {
      setSubmitting(false);
    }
  };

  return { execute, submitting };
}

// ---------------------------------------------------------------------------
// Update inventory item hook (metadata-only)
// ---------------------------------------------------------------------------

export function useUpdateInventoryItem() {
  const { selectedFarmId } = useMockData();
  const farmId = selectedFarmId === 'all' ? 'farm-001' : selectedFarmId;
  const [submitting, setSubmitting] = useState(false);

  const execute = async (input: {
    item_id: string;
    product_name?: string;
    category?: string;
    low_stock_threshold?: number | null;
    storage_location_id?: string | null;
    notes?: string | null;
  }) => {
    setSubmitting(true);
    try {
      const result = await callUpdateInventoryItem({ farm_id: farmId, ...input });
      return { success: true as const, data: result.data };
    } catch (err) {
      return { success: false as const, error: err instanceof Error ? err.message : 'Blad zapisu' };
    } finally {
      setSubmitting(false);
    }
  };

  return { execute, submitting };
}
