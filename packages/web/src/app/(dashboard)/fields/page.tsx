'use client';

import { useState, useMemo, useCallback, useEffect, useRef } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import dynamic from 'next/dynamic';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ProgressBar } from '@/components/ui/progress-bar';
import { SkeletonCard } from '@/components/ui/skeleton';
import { useMockData } from '@/lib/mock-data-context';
import { callDeleteField, callListFarms, callListFields, type FieldListItem } from '@/lib/firebase-callable';
import type { FieldFeature } from '@/components/map/FieldMap';
import type { Parcel } from '@/lib/mock-data/types';
import { deriveCurrentCrop, derivePreviousCrop, derivePlannedCrop } from '@/lib/mock-data/crop-rotation-utils';

// ---------------------------------------------------------------------------
// Dynamic map (no SSR — heavy Mapbox dep)
// ---------------------------------------------------------------------------

const FieldMap = dynamic(
  () => import('@/components/map/FieldMap').then((m) => ({ default: m.FieldMap })),
  { ssr: false, loading: () => <SkeletonCard /> },
);

const FieldMiniMap = dynamic(
  () => import('@/components/map/FieldMiniMap').then((m) => ({ default: m.FieldMiniMap })),
  { ssr: false, loading: () => <div className="w-full h-full bg-soil-100 animate-pulse rounded-lg" /> },
);

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

type ViewMode = 'list' | 'grid' | 'map' | 'split';
type SortKey = 'name' | 'area_ha' | 'crop' | 'previous_crop' | 'planned_crop' | 'soil_type' | 'farm' | 'ph' | 'plan' | 'health' | 'dzialka' | 'powiat' | 'gmina' | 'obreb' | 'teryt';
type SortDir = 'asc' | 'desc';

interface Filters {
  crop: string;
  previousCrop: string;
  plannedCrop: string;
  soilType: string;
  planStatus: string;
  phRange: string;
  phosphorusClass: string;
  potassiumClass: string;
  magnesiumClass: string;
  powiat: string;
  gmina: string;
  obreb: string;
}

// ---------------------------------------------------------------------------
// Column config
// ---------------------------------------------------------------------------

interface ColumnDef {
  key: string;
  label: string;
  defaultVisible: boolean;
  /** Always shown, cannot be toggled off */
  locked?: boolean;
}

const ALL_COLUMNS: ColumnDef[] = [
  { key: 'color', label: 'Kolor', defaultVisible: true, locked: true },
  { key: 'name', label: 'Nazwa', defaultVisible: true, locked: true },
  { key: 'farm', label: 'Gospodarstwo', defaultVisible: true },
  { key: 'area_ha', label: 'Powierzchnia', defaultVisible: true },
  { key: 'crop', label: 'Uprawa aktualna', defaultVisible: true },
  { key: 'soil_type', label: 'Gleba', defaultVisible: true },
  { key: 'ph', label: 'pH', defaultVisible: true },
  { key: 'plan', label: 'Plan nawozowy', defaultVisible: true },
  { key: 'health', label: 'Kondycja', defaultVisible: true },
  { key: 'crop_variety', label: 'Odmiana', defaultVisible: false },
  { key: 'previous_crop', label: 'Uprawa poprzednia', defaultVisible: false },
  { key: 'planned_crop', label: 'Uprawa planowana', defaultVisible: false },
  { key: 'organic_matter', label: 'Materia org.', defaultVisible: false },
  { key: 'phosphorus', label: 'Fosfor (P)', defaultVisible: false },
  { key: 'potassium', label: 'Potas (K)', defaultVisible: false },
  { key: 'magnesium', label: 'Magnez (Mg)', defaultVisible: false },
  { key: 'dzialka', label: 'Dzialka ewid.', defaultVisible: false },
  { key: 'powiat', label: 'Powiat', defaultVisible: false },
  { key: 'gmina', label: 'Gmina', defaultVisible: false },
  { key: 'obreb', label: 'Obreb', defaultVisible: false },
  { key: 'teryt', label: 'TERYT', defaultVisible: false },
];

const COLUMNS_STORAGE_KEY = 'meteotrack_fields_columns';

function loadColumnPrefs(): Set<string> {
  if (typeof window === 'undefined') return new Set(ALL_COLUMNS.filter(c => c.defaultVisible).map(c => c.key));
  try {
    const raw = localStorage.getItem(COLUMNS_STORAGE_KEY);
    if (raw) return new Set(JSON.parse(raw) as string[]);
  } catch { /* ignore */ }
  return new Set(ALL_COLUMNS.filter(c => c.defaultVisible).map(c => c.key));
}

function saveColumnPrefs(keys: Set<string>) {
  try { localStorage.setItem(COLUMNS_STORAGE_KEY, JSON.stringify([...keys])); } catch { /* ignore */ }
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function getPhColor(ph: number): string {
  if (ph < 5.5) return 'text-red-600';
  if (ph < 6.0) return 'text-amber-600';
  return 'text-field-700';
}

function getSoilHealthScore(ph: number, om: number, cec: number): number {
  const phS = ph >= 5.5 && ph <= 7.0 ? 100 : ph < 5.5 ? (ph / 5.5) * 100 : Math.max(0, 100 - (ph - 7.0) * 50);
  const omS = Math.min((om / 3.5) * 100, 100);
  const cecS = Math.min((cec / 20) * 100, 100);
  return Math.round(phS * 0.4 + omS * 0.35 + cecS * 0.25);
}

function getSoilHealthColor(s: number): 'field' | 'harvest' | 'red' {
  if (s >= 70) return 'field'; if (s >= 45) return 'harvest'; return 'red';
}

function getFarmName(farmId: string | undefined, farmsList: { id: string; name: string }[]): string {
  return farmsList.find(fm => fm.id === farmId)?.name ?? '';
}

function getParcelsSummary(parcels: Parcel[]) {
  const uniqueGminy = [...new Set(parcels.map(p => p.gmina))];
  const uniquePowiaty = [...new Set(parcels.map(p => p.powiat))];
  const uniqueObreby = [...new Set(parcels.map(p => p.obreb))];
  const dzialkaDisplay = parcels.length <= 3
    ? parcels.map(p => p.number).join(', ')
    : `${parcels[0].number} +${parcels.length - 1}`;
  const gminaDisplay = uniqueGminy.length === 1
    ? uniqueGminy[0]
    : `${uniqueGminy[0]} +${uniqueGminy.length - 1}`;
  return { uniqueGminy, uniquePowiaty, uniqueObreby, dzialkaDisplay, gminaDisplay };
}

// ---------------------------------------------------------------------------
// Icons (compact)
// ---------------------------------------------------------------------------

function ListIcon({ active }: { active: boolean }) {
  return <svg width="16" height="16" viewBox="0 0 18 18" fill="none" className={active ? 'text-field-700' : 'text-soil-400'}><path d="M2 4h14M2 9h14M2 14h14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" /></svg>;
}
function GridIcon({ active }: { active: boolean }) {
  return (
    <svg width="16" height="16" viewBox="0 0 18 18" fill="none" className={active ? 'text-field-700' : 'text-soil-400'}>
      <rect x="1" y="1" width="7" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.5" fill={active ? 'currentColor' : 'none'} fillOpacity={active ? 0.15 : 0} />
      <rect x="10" y="1" width="7" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.5" fill={active ? 'currentColor' : 'none'} fillOpacity={active ? 0.15 : 0} />
      <rect x="1" y="10" width="7" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.5" fill={active ? 'currentColor' : 'none'} fillOpacity={active ? 0.15 : 0} />
      <rect x="10" y="10" width="7" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.5" fill={active ? 'currentColor' : 'none'} fillOpacity={active ? 0.15 : 0} />
    </svg>
  );
}
function MapIcon({ active }: { active: boolean }) {
  return (
    <svg width="16" height="16" viewBox="0 0 18 18" fill="none" className={active ? 'text-field-700' : 'text-soil-400'}>
      <path d="M1 4.5L6 2L12 5L17 2.5V13.5L12 16L6 13L1 15.5V4.5Z" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" fill={active ? 'currentColor' : 'none'} fillOpacity={active ? 0.15 : 0} />
      <path d="M6 2V13M12 5V16" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}
function SplitIcon({ active }: { active: boolean }) {
  return (
    <svg width="16" height="16" viewBox="0 0 18 18" fill="none" className={active ? 'text-field-700' : 'text-soil-400'}>
      <rect x="1" y="1" width="7" height="16" rx="1.5" stroke="currentColor" strokeWidth="1.5" fill={active ? 'currentColor' : 'none'} fillOpacity={active ? 0.15 : 0} />
      <rect x="10" y="1" width="7" height="16" rx="1.5" stroke="currentColor" strokeWidth="1.5" fill={active ? 'currentColor' : 'none'} fillOpacity={active ? 0.15 : 0} />
    </svg>
  );
}
function ChevronDown() { return <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M4 6l4 4 4-4" /></svg>; }
function GearIcon() { return <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="8" cy="8" r="2" /><path d="M13.6 10a1.2 1.2 0 00.2 1.3l.04.04a1.45 1.45 0 11-2.05 2.05l-.04-.04a1.2 1.2 0 00-1.3-.2 1.2 1.2 0 00-.73 1.1v.12a1.45 1.45 0 11-2.9 0v-.06a1.2 1.2 0 00-.78-1.1 1.2 1.2 0 00-1.3.2l-.04.04a1.45 1.45 0 11-2.05-2.05l.04-.04a1.2 1.2 0 00.2-1.3 1.2 1.2 0 00-1.1-.73h-.12a1.45 1.45 0 110-2.9h.06a1.2 1.2 0 001.1-.78 1.2 1.2 0 00-.2-1.3l-.04-.04A1.45 1.45 0 114.4 2.2l.04.04a1.2 1.2 0 001.3.2h.06a1.2 1.2 0 00.73-1.1V1.2a1.45 1.45 0 112.9 0v.06a1.2 1.2 0 00.73 1.1 1.2 1.2 0 001.3-.2l.04-.04a1.45 1.45 0 112.05 2.05l-.04.04a1.2 1.2 0 00-.2 1.3v.06a1.2 1.2 0 001.1.73h.12a1.45 1.45 0 010 2.9h-.06a1.2 1.2 0 00-1.1.73z" /></svg>; }
function FilterIcon() { return <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M1.5 2h13l-5 6.3V13l-3 2V8.3L1.5 2z" /></svg>; }
function SortArrows({ dir }: { dir?: SortDir }) {
  return <svg width="10" height="10" viewBox="0 0 12 12" fill="none" className="inline ml-0.5"><path d="M6 2L9 5H3L6 2Z" fill={dir === 'asc' ? 'currentColor' : '#D4C4B0'} /><path d="M6 10L3 7H9L6 10Z" fill={dir === 'desc' ? 'currentColor' : '#D4C4B0'} /></svg>;
}

// ---------------------------------------------------------------------------
// Reusable select
// ---------------------------------------------------------------------------

function Select({ value, onChange, options, className = '' }: {
  value: string; onChange: (v: string) => void;
  options: { value: string; label: string }[]; className?: string;
}) {
  return (
    <div className={`relative ${className}`}>
      <select value={value} onChange={(e) => onChange(e.target.value)}
        className="appearance-none w-full px-2.5 py-1.5 pr-7 rounded-input border border-soil-200 bg-white text-soil-800 font-body text-xs focus:ring-2 focus:ring-field-300 focus:border-field-500 outline-none cursor-pointer">
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
      <div className="absolute right-2 top-1/2 -translate-y-1/2 pointer-events-none text-soil-400"><ChevronDown /></div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Page
// ---------------------------------------------------------------------------

export default function FieldsPage() {
  const router = useRouter();
  const { soilResults, plans, operatingMode, selectedFarmId, setSelectedFarmId, cropRotations, refreshData } = useMockData();

  // Real data fetching
  const [farms, setFarms] = useState<Array<{ id: string; name: string; producerCode: string | null; totalAreaHectares: number; fieldCount: number; status: string }>>([]);
  const [allFields, setAllFields] = useState<(FieldListItem & { farm_id: string })[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Fetch farms and fields
  useEffect(() => {
    let isMounted = true;

    async function fetchData() {
      try {
        setIsLoading(true);

        // Fetch farms
        const farmsResult = await callListFarms();
        if (!isMounted) return;

        const fetchedFarms = farmsResult.data.farms;
        setFarms(fetchedFarms);

        // Fetch fields for all farms
        const fieldsPromises = fetchedFarms.map(farm =>
          callListFields({ farmId: farm.id })
            .then(res => res.data.fields.map(f => ({ ...f, farm_id: f.farmId })))
            .catch(err => {
              console.error(`Error fetching fields for farm ${farm.id}:`, err);
              return [];
            })
        );

        const fieldsArrays = await Promise.all(fieldsPromises);
        if (!isMounted) return;

        const allFieldsFlat = fieldsArrays.flat();
        setAllFields(allFieldsFlat);
      } catch (error) {
        console.error('Error fetching farms/fields:', error);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    }

    fetchData();

    return () => {
      isMounted = false;
    };
  }, [refreshData]);

  // Filter fields by selected farm
  const filteredByFarmFields = useMemo(() => {
    if (selectedFarmId === 'all') return allFields;
    return allFields.filter(f => f.farm_id === selectedFarmId);
  }, [allFields, selectedFarmId]);

  // Enrich fields with crop data from rotation entries
  const enrichedAllFields = useMemo(() => filteredByFarmFields.map(f => {
    // Create a minimal MockField object for crop derivation functions
    const mockField = {
      id: f.id,
      name: f.name,
      area_ha: f.areaHectares,
      crop: f.currentCropName || '',
      crop_variety: f.currentCropVariety || '',
      previous_crop: '',
      soil_type: '',
      color: f.displayColor,
      farm_id: f.farmId,
      boundary: f.boundary,
    };
    const derived = deriveCurrentCrop(cropRotations, mockField);
    const prevCrop = derivePreviousCrop(cropRotations, f.id);
    const planned = derivePlannedCrop(cropRotations, f.id);
    return {
      ...f,
      // Map API fields to match MockField interface
      area_ha: f.areaHectares,
      color: f.displayColor,
      crop: derived.crop || f.currentCropName || '',
      crop_variety: derived.variety || f.currentCropVariety || '',
      previous_crop: prevCrop || '',
      planned_crop: planned?.crop || '',
      soil_type: '', // Not available in API yet
      parcels: [] as Parcel[], // Not available in API yet
      boundary: f.boundary,
    };
  }), [filteredByFarmFields, cropRotations]);

  // View
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  useEffect(() => { if (window.matchMedia('(min-width: 1024px)').matches) setViewMode('split'); }, []);

  // Filters
  const [filters, setFilters] = useState<Filters>({ crop: 'all', previousCrop: 'all', plannedCrop: 'all', soilType: 'all', planStatus: 'all', phRange: 'all', phosphorusClass: 'all', potassiumClass: 'all', magnesiumClass: 'all', powiat: 'all', gmina: 'all', obreb: 'all' });
  const updateFilter = useCallback((key: keyof Filters, val: string) => setFilters(p => ({ ...p, [key]: val })), []);

  // Selection
  const [selectionMode, setSelectionMode] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const toggleSelect = useCallback((id: string) => setSelectedIds(p => { const n = new Set(p); if (n.has(id)) n.delete(id); else n.add(id); return n; }), []);
  const clearSelection = useCallback(() => { setSelectedIds(new Set()); setSelectionMode(false); }, []);

  // Sort
  const [sortKey, setSortKey] = useState<SortKey>('name');
  const [sortDir, setSortDir] = useState<SortDir>('asc');
  const handleSort = useCallback((key: SortKey) => { if (sortKey === key) setSortDir(d => d === 'asc' ? 'desc' : 'asc'); else { setSortKey(key); setSortDir('asc'); } }, [sortKey]);

  // Column config
  const [visibleCols, setVisibleCols] = useState<Set<string>>(() => loadColumnPrefs());
  const [colMenuOpen, setColMenuOpen] = useState(false);
  const toggleColumn = useCallback((key: string) => {
    setVisibleCols(prev => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key); else next.add(key);
      saveColumnPrefs(next);
      return next;
    });
  }, []);
  const isColVisible = useCallback((key: string) => visibleCols.has(key), [visibleCols]);
  const colMenuRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!colMenuOpen) return;
    const handler = (e: MouseEvent) => { if (colMenuRef.current && !colMenuRef.current.contains(e.target as Node)) setColMenuOpen(false); };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [colMenuOpen]);

  // Popover: filters
  const [filterMenuOpen, setFilterMenuOpen] = useState(false);
  const filterMenuRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!filterMenuOpen) return;
    const handler = (e: MouseEvent) => { if (filterMenuRef.current && !filterMenuRef.current.contains(e.target as Node)) setFilterMenuOpen(false); };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [filterMenuOpen]);

  // Map highlight
  const [highlightFieldId, setHighlightFieldId] = useState<string | null>(null);

  // Delete dialog
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleteBlockedFields, setDeleteBlockedFields] = useState<{ id: string; name: string; reason: string }[]>([]);

  // Table horizontal scroll indicators
  const tableScrollRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  const updateScrollIndicators = useCallback(() => {
    const el = tableScrollRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 4);
    setCanScrollRight(el.scrollLeft < el.scrollWidth - el.clientWidth - 4);
  }, []);
  useEffect(() => {
    updateScrollIndicators();
    const el = tableScrollRef.current;
    if (!el) return;
    const ro = new ResizeObserver(updateScrollIndicators);
    ro.observe(el);
    return () => ro.disconnect();
  }, [updateScrollIndicators, viewMode, visibleCols]);
  const scrollTable = useCallback((dir: 'left' | 'right') => {
    const el = tableScrollRef.current;
    if (!el) return;
    el.scrollBy({ left: dir === 'left' ? -200 : 200, behavior: 'smooth' });
  }, []);

  // Filter options
  const uniqueCrops = useMemo(() => [...new Set(enrichedAllFields.map(f => f.crop))].sort(), [enrichedAllFields]);
  const uniquePreviousCrops = useMemo(() => [...new Set(enrichedAllFields.map(f => f.previous_crop))].sort(), [enrichedAllFields]);
  const uniquePlannedCrops = useMemo(() => [...new Set(enrichedAllFields.map(f => f.planned_crop).filter(Boolean))].sort() as string[], [enrichedAllFields]);
  const uniqueSoils = useMemo(() => [...new Set(enrichedAllFields.map(f => f.soil_type))].sort(), [enrichedAllFields]);
  const uniquePowiaty = useMemo(() => [...new Set(enrichedAllFields.flatMap(f => f.parcels?.map(p => p.powiat) ?? []))].sort(), [enrichedAllFields]);
  const uniqueGminy = useMemo(() => [...new Set(enrichedAllFields.flatMap(f => f.parcels?.map(p => p.gmina) ?? []))].sort(), [enrichedAllFields]);
  const uniqueObreby = useMemo(() => [...new Set(enrichedAllFields.flatMap(f => f.parcels?.map(p => p.obreb) ?? []))].sort(), [enrichedAllFields]);

  // Filtered + sorted
  const filteredFields = useMemo(() => {
    let r = [...enrichedAllFields];
    if (filters.crop !== 'all') r = r.filter(f => f.crop === filters.crop);
    if (filters.previousCrop !== 'all') r = r.filter(f => f.previous_crop === filters.previousCrop);
    if (filters.plannedCrop !== 'all') r = r.filter(f => f.planned_crop === filters.plannedCrop);
    if (filters.soilType !== 'all') r = r.filter(f => f.soil_type === filters.soilType);
    if (filters.planStatus !== 'all') r = r.filter(f => { const p = plans.find(pp => pp.field_id === f.id); return filters.planStatus === 'none' ? !p : p?.status === filters.planStatus; });
    if (filters.phRange !== 'all') r = r.filter(f => { const s = soilResults.find(ss => ss.field_id === f.id); if (!s) return false; if (filters.phRange === 'low') return s.ph_kcl < 5.5; if (filters.phRange === 'ok') return s.ph_kcl >= 5.5 && s.ph_kcl <= 7.0; return s.ph_kcl > 7.0; });
    if (filters.phosphorusClass !== 'all') r = r.filter(f => { const s = soilResults.find(ss => ss.field_id === f.id); return s?.p_class === filters.phosphorusClass; });
    if (filters.potassiumClass !== 'all') r = r.filter(f => { const s = soilResults.find(ss => ss.field_id === f.id); return s?.k_class === filters.potassiumClass; });
    if (filters.magnesiumClass !== 'all') r = r.filter(f => { const s = soilResults.find(ss => ss.field_id === f.id); return s?.mg_class === filters.magnesiumClass; });
    if (filters.powiat !== 'all') r = r.filter(f => f.parcels?.some(p => p.powiat === filters.powiat));
    if (filters.gmina !== 'all') r = r.filter(f => f.parcels?.some(p => p.gmina === filters.gmina));
    if (filters.obreb !== 'all') r = r.filter(f => f.parcels?.some(p => p.obreb === filters.obreb));
    return [...r].sort((a, b) => {
      let c = 0;
      if (sortKey === 'ph') {
        const sa = soilResults.find(s => s.field_id === a.id)?.ph_kcl ?? -1;
        const sb = soilResults.find(s => s.field_id === b.id)?.ph_kcl ?? -1;
        c = sa - sb;
      } else if (sortKey === 'plan') {
        const pa = plans.find(p => p.field_id === a.id)?.status ?? '';
        const pb = plans.find(p => p.field_id === b.id)?.status ?? '';
        c = pa.localeCompare(pb, 'pl');
      } else if (sortKey === 'health') {
        const ha = (() => { const s = soilResults.find(ss => ss.field_id === a.id); return s ? getSoilHealthScore(s.ph_kcl, s.organic_matter_pct, s.cec_cmol) : -1; })();
        const hb = (() => { const s = soilResults.find(ss => ss.field_id === b.id); return s ? getSoilHealthScore(s.ph_kcl, s.organic_matter_pct, s.cec_cmol) : -1; })();
        c = ha - hb;
      } else if (sortKey === 'farm') {
        c = (a.farm_id ?? '').localeCompare(b.farm_id ?? '', 'pl');
      } else if (sortKey === 'dzialka') {
        c = (a.parcels?.[0]?.number ?? '').localeCompare(b.parcels?.[0]?.number ?? '', 'pl');
      } else if (sortKey === 'powiat') {
        c = (a.parcels?.[0]?.powiat ?? '').localeCompare(b.parcels?.[0]?.powiat ?? '', 'pl');
      } else if (sortKey === 'gmina') {
        c = (a.parcels?.[0]?.gmina ?? '').localeCompare(b.parcels?.[0]?.gmina ?? '', 'pl');
      } else if (sortKey === 'obreb') {
        c = (a.parcels?.[0]?.obreb ?? '').localeCompare(b.parcels?.[0]?.obreb ?? '', 'pl');
      } else if (sortKey === 'teryt') {
        c = (a.parcels?.[0]?.teryt ?? '').localeCompare(b.parcels?.[0]?.teryt ?? '', 'pl');
      } else if (sortKey === 'planned_crop') {
        c = (a.planned_crop ?? '').localeCompare(b.planned_crop ?? '', 'pl');
      } else {
        const va = a[sortKey]; const vb = b[sortKey];
        c = typeof va === 'number' ? va - (vb as number) : String(va).localeCompare(String(vb), 'pl');
      }
      return sortDir === 'asc' ? c : -c;
    });
  }, [enrichedAllFields, filters, plans, soilResults, sortKey, sortDir]);

  // selectAll needs filteredFields
  const selectAll = useCallback(() => setSelectedIds(new Set(filteredFields.map(f => f.id))), [filteredFields]);

  // Stats
  const stats = useMemo(() => {
    const totalHa = Math.round(filteredFields.reduce((s, f) => s + f.area_ha, 0) * 100) / 100;
    const soils = filteredFields.map(f => soilResults.find(s => s.field_id === f.id)).filter(Boolean);
    const avgPh = soils.length > 0 ? soils.reduce((s, r) => s + r!.ph_kcl, 0) / soils.length : 0;
    const activePlans = filteredFields.filter(f => plans.find(p => p.field_id === f.id && p.status === 'active')).length;
    const needsAtt = filteredFields.filter(f => { const s = soilResults.find(ss => ss.field_id === f.id); return s && (s.ph_kcl < 5.5 || s.organic_matter_pct < 1.5); }).length;
    return { totalHa, avgPh, activePlans, needsAtt, totalPlans: plans.length };
  }, [filteredFields, soilResults, plans]);

  // Map features
  const mapFields: FieldFeature[] = useMemo(() => {
    return filteredFields
      .filter(f => f.centroid && f.boundary) // Only include fields with valid data
      .map(f => ({
        id: f.id,
        name: f.name,
        cropName: f.crop,
        displayColor: f.color,
        areaHectares: f.area_ha,
        centroid: f.centroid!,
        boundary: f.boundary!,
      }));
  }, [filteredFields]);

  const mapboxToken = process.env.NEXT_PUBLIC_MAPBOX_TOKEN ?? '';
  const activeFiltersCount = Object.values(filters).filter(v => v !== 'all').length + (selectedFarmId !== 'all' ? 1 : 0);

  const handleFieldNav = useCallback((id: string) => {
    if (selectionMode) { toggleSelect(id); return; }
    router.push(`/fields/${id}`);
  }, [router, selectionMode, toggleSelect]);

  // Delete: check for linked data and open dialog
  const handleDeleteClick = useCallback(() => {
    const blocked: { id: string; name: string; reason: string }[] = [];
    for (const fid of selectedIds) {
      const field = enrichedAllFields.find(f => f.id === fid);
      if (!field) continue;
      const hasSoil = soilResults.some(s => s.field_id === fid);
      const hasPlan = plans.some(p => p.field_id === fid && (p.status === 'active' || p.status === 'draft'));
      if (hasSoil || hasPlan) {
        const reasons: string[] = [];
        if (hasSoil) reasons.push('wyniki badan gleby');
        if (hasPlan) reasons.push('plan nawozowy');
        blocked.push({ id: fid, name: field.name, reason: reasons.join(', ') });
      }
    }
    setDeleteBlockedFields(blocked);
    setDeleteDialogOpen(true);
  }, [selectedIds, enrichedAllFields, soilResults, plans]);

  const handleDeleteConfirm = useCallback(async () => {
    const deletableIds = [...selectedIds].filter(
      (fid) => !deleteBlockedFields.some((b) => b.id === fid),
    );
    if (deletableIds.length > 0) {
      await Promise.allSettled(
        deletableIds.map((fid) => callDeleteField({ fieldId: fid })),
      );
      refreshData();
    }
    setDeleteDialogOpen(false);
    setDeleteBlockedFields([]);
    clearSelection();
  }, [selectedIds, deleteBlockedFields, clearSelection, refreshData]);

  // Loading state
  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="w-16 h-16 mx-auto mb-4 border-4 border-field-200 border-t-field-600 rounded-full animate-spin"></div>
          <p className="text-sm text-soil-500 font-body">Ładowanie pól...</p>
        </div>
      </div>
    );
  }

  // Empty state
  if (enrichedAllFields.length === 0) {
    return (
      <div className="flex items-center justify-center min-h-[60vh] animate-fade-in-up">
        <Card className="max-w-md text-center" padding="lg">
          <div className="w-20 h-20 mx-auto bg-field-50 rounded-full flex items-center justify-center mb-4">
            <svg width="40" height="40" viewBox="0 0 40 40" fill="none" className="text-field-400"><rect x="4" y="8" width="32" height="24" rx="3" stroke="currentColor" strokeWidth="2" strokeDasharray="4 3" /><path d="M20 16v8M16 20h8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
          </div>
          <h3 className="text-lg font-semibold text-soil-900 font-body mb-2">Brak pol w gospodarstwie</h3>
          <p className="text-sm text-soil-500 font-body mb-6">Dodaj pola recznie lub zaimportuj z pliku GML.</p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Link href="/fields/import-gml" className="px-5 py-2.5 border border-soil-300 text-soil-700 text-sm font-medium rounded-button hover:bg-soil-50 transition-colors font-body">Import GML</Link>
            <Link href="/fields/new" className="px-5 py-2.5 bg-field-700 hover:bg-field-800 text-white text-sm font-medium rounded-button transition-colors font-body">+ Dodaj pole</Link>
          </div>
        </Card>
      </div>
    );
  }

  const showList = viewMode === 'list' || viewMode === 'grid' || viewMode === 'split';
  const showMap = viewMode === 'map' || viewMode === 'split';

  return (
    <div className="space-y-5 animate-fade-in-up">
      {/* ================================================================ */}
      {/* COMPACT TOOLBAR — single row                                     */}
      {/* ================================================================ */}
      <div className="bg-white rounded-card shadow-card px-4 py-3 animate-fade-in-up relative z-20">
        <div className="flex items-center gap-3 flex-wrap">
          {/* Left: title + inline stats */}
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <h2 className="text-base font-display font-semibold text-soil-900 shrink-0">Pola</h2>
            <div className="hidden sm:flex items-center gap-2 text-xs font-body text-soil-500 overflow-x-auto">
              <span className="shrink-0 inline-flex items-center gap-1 bg-soil-50 px-2 py-0.5 rounded-full">
                <span className="font-mono font-bold text-soil-800">{filteredFields.length}</span> pol
                <span className="text-soil-300 mx-0.5">&middot;</span>
                <span className="font-mono font-bold text-soil-800">{stats.totalHa.toFixed(2)}</span> ha
              </span>
              <span className="shrink-0 inline-flex items-center gap-1 bg-soil-50 px-2 py-0.5 rounded-full">
                pH <span className={`font-mono font-bold ${stats.avgPh >= 6.0 ? 'text-field-700' : stats.avgPh > 0 ? 'text-amber-600' : 'text-soil-400'}`}>{stats.avgPh > 0 ? stats.avgPh.toFixed(1) : '—'}</span>
              </span>
              <span className="shrink-0 inline-flex items-center gap-1 bg-soil-50 px-2 py-0.5 rounded-full">
                <span className="font-mono font-bold text-field-700">{stats.activePlans}</span>/{stats.totalPlans} planow
              </span>
              {stats.needsAtt > 0 && (
                <span className="shrink-0 inline-flex items-center gap-1 bg-amber-50 text-amber-700 px-2 py-0.5 rounded-full">
                  <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" /><line x1="12" y1="9" x2="12" y2="13" /><line x1="12" y1="17" x2="12.01" y2="17" /></svg>
                  <span className="font-mono font-bold">{stats.needsAtt}</span>
                </span>
              )}
            </div>
          </div>

          {/* Right: actions */}
          <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
            {/* Filter popover */}
            <div ref={filterMenuRef} className="relative">
              <button onClick={() => setFilterMenuOpen(p => !p)}
                className={`flex items-center gap-1 px-2.5 py-1.5 text-xs font-body rounded-button border transition-colors ${filterMenuOpen || activeFiltersCount > 0 ? 'bg-field-50 border-field-300 text-field-800' : 'border-soil-200 text-soil-500 hover:bg-soil-50 hover:text-soil-700'}`}>
                <FilterIcon />
                <span className="hidden sm:inline">Filtry</span>
                {activeFiltersCount > 0 && <span className="w-4 h-4 rounded-full bg-field-700 text-white text-[10px] flex items-center justify-center font-bold">{activeFiltersCount}</span>}
              </button>
              {filterMenuOpen && (
                <div className="absolute left-0 top-full mt-1 z-50 bg-white rounded-card shadow-lg border border-soil-200 p-4 w-72">
                  <div className="flex items-center justify-between mb-3">
                    <p className="text-xs text-soil-600 font-body font-medium">Filtrowanie</p>
                    {activeFiltersCount > 0 && (
                      <button onClick={() => { setFilters({ crop: 'all', previousCrop: 'all', plannedCrop: 'all', soilType: 'all', planStatus: 'all', phRange: 'all', phosphorusClass: 'all', potassiumClass: 'all', magnesiumClass: 'all', powiat: 'all', gmina: 'all', obreb: 'all' }); setSelectedFarmId('all'); }}
                        className="text-[10px] text-field-700 font-body hover:underline">Wyczysc ({activeFiltersCount})</button>
                    )}
                  </div>
                  <div className="space-y-2.5">
                    {farms.length > 1 && <div>
                      <label className="text-[10px] text-soil-400 font-body uppercase tracking-wider mb-1 block">Gospodarstwo</label>
                      <Select value={selectedFarmId} onChange={(v) => setSelectedFarmId(v)} options={[{ value: 'all', label: 'Wszystkie' }, ...farms.map(f => ({ value: f.id, label: f.name }))]} />
                    </div>}
                    <div>
                      <label className="text-[10px] text-soil-400 font-body uppercase tracking-wider mb-1 block">Uprawa aktualna</label>
                      <Select value={filters.crop} onChange={(v) => updateFilter('crop', v)} options={[{ value: 'all', label: 'Wszystkie' }, ...uniqueCrops.map(c => ({ value: c, label: c }))]} />
                    </div>
                    <div className={uniquePlannedCrops.length > 0 ? 'grid grid-cols-2 gap-1.5' : ''}>
                      <div>
                        <label className="text-[10px] text-soil-400 font-body uppercase tracking-wider mb-1 block">Poprzednia</label>
                        <Select value={filters.previousCrop} onChange={(v) => updateFilter('previousCrop', v)} options={[{ value: 'all', label: 'Wsz.' }, ...uniquePreviousCrops.map(c => ({ value: c, label: c }))]} />
                      </div>
                      {uniquePlannedCrops.length > 0 && <div>
                        <label className="text-[10px] text-soil-400 font-body uppercase tracking-wider mb-1 block">Planowana</label>
                        <Select value={filters.plannedCrop} onChange={(v) => updateFilter('plannedCrop', v)} options={[{ value: 'all', label: 'Wsz.' }, ...uniquePlannedCrops.map(c => ({ value: c, label: c }))]} />
                      </div>}
                    </div>
                    <div>
                      <label className="text-[10px] text-soil-400 font-body uppercase tracking-wider mb-1 block">Gleba</label>
                      <Select value={filters.soilType} onChange={(v) => updateFilter('soilType', v)} options={[{ value: 'all', label: 'Wszystkie' }, ...uniqueSoils.map(s => ({ value: s, label: s }))]} />
                    </div>
                    <div>
                      <label className="text-[10px] text-soil-400 font-body uppercase tracking-wider mb-1 block">Plan nawozowy</label>
                      <Select value={filters.planStatus} onChange={(v) => updateFilter('planStatus', v)} options={[{ value: 'all', label: 'Wszystkie' }, { value: 'active', label: 'Aktywny' }, { value: 'draft', label: 'Szkic' }, { value: 'completed', label: 'Wykonany' }, { value: 'none', label: 'Brak planu' }]} />
                    </div>
                    <div className="pt-2 border-t border-soil-100 mt-1">
                      <p className="text-[10px] text-soil-400 font-body uppercase tracking-wider mb-2">Chemia gleby</p>
                      <div className="space-y-2">
                        <div>
                          <label className="text-[10px] text-soil-400 font-body uppercase tracking-wider mb-1 block">pH</label>
                          <Select value={filters.phRange} onChange={(v) => updateFilter('phRange', v)} options={[{ value: 'all', label: 'Wszystkie' }, { value: 'low', label: '< 5.5 kwasne' }, { value: 'ok', label: '5.5-7.0 OK' }, { value: 'high', label: '> 7.0 zasadowe' }]} />
                        </div>
                        <div className="grid grid-cols-3 gap-1.5">
                          <div>
                            <label className="text-[10px] text-soil-400 font-body uppercase tracking-wider mb-1 block">P</label>
                            <Select value={filters.phosphorusClass} onChange={(v) => updateFilter('phosphorusClass', v)} options={[{ value: 'all', label: 'Wsz.' }, { value: 'bardzo_niska', label: 'B.niska' }, { value: 'niska', label: 'Niska' }, { value: 'srednia', label: 'Sredn.' }, { value: 'wysoka', label: 'Wysoka' }, { value: 'bardzo_wysoka', label: 'B.wys.' }]} />
                          </div>
                          <div>
                            <label className="text-[10px] text-soil-400 font-body uppercase tracking-wider mb-1 block">K</label>
                            <Select value={filters.potassiumClass} onChange={(v) => updateFilter('potassiumClass', v)} options={[{ value: 'all', label: 'Wsz.' }, { value: 'bardzo_niska', label: 'B.niska' }, { value: 'niska', label: 'Niska' }, { value: 'srednia', label: 'Sredn.' }, { value: 'wysoka', label: 'Wysoka' }, { value: 'bardzo_wysoka', label: 'B.wys.' }]} />
                          </div>
                          <div>
                            <label className="text-[10px] text-soil-400 font-body uppercase tracking-wider mb-1 block">Mg</label>
                            <Select value={filters.magnesiumClass} onChange={(v) => updateFilter('magnesiumClass', v)} options={[{ value: 'all', label: 'Wsz.' }, { value: 'bardzo_niska', label: 'B.niska' }, { value: 'niska', label: 'Niska' }, { value: 'srednia', label: 'Sredn.' }, { value: 'wysoka', label: 'Wysoka' }, { value: 'bardzo_wysoka', label: 'B.wys.' }]} />
                          </div>
                        </div>
                      </div>
                    </div>
                    {uniquePowiaty.length > 0 && <div className="pt-2 border-t border-soil-100 mt-1">
                      <p className="text-[10px] text-soil-400 font-body uppercase tracking-wider mb-2">Lokalizacja ewidencyjna</p>
                      <div className="grid grid-cols-3 gap-1.5">
                        <div>
                          <label className="text-[10px] text-soil-400 font-body uppercase tracking-wider mb-1 block">Powiat</label>
                          <Select value={filters.powiat} onChange={(v) => updateFilter('powiat', v)} options={[{ value: 'all', label: 'Wsz.' }, ...uniquePowiaty.map(p => ({ value: p, label: p }))]} />
                        </div>
                        <div>
                          <label className="text-[10px] text-soil-400 font-body uppercase tracking-wider mb-1 block">Gmina</label>
                          <Select value={filters.gmina} onChange={(v) => updateFilter('gmina', v)} options={[{ value: 'all', label: 'Wsz.' }, ...uniqueGminy.map(g => ({ value: g, label: g }))]} />
                        </div>
                        <div>
                          <label className="text-[10px] text-soil-400 font-body uppercase tracking-wider mb-1 block">Obreb</label>
                          <Select value={filters.obreb} onChange={(v) => updateFilter('obreb', v)} options={[{ value: 'all', label: 'Wsz.' }, ...uniqueObreby.map(o => ({ value: o, label: o }))]} />
                        </div>
                      </div>
                    </div>}
                  </div>
                </div>
              )}
            </div>

            {/* Column config (list view only) */}
            {viewMode === 'list' && (
              <div ref={colMenuRef} className="relative">
                <button onClick={() => setColMenuOpen(p => !p)}
                  className={`flex items-center gap-1 px-2.5 py-1.5 text-xs font-body rounded-button border transition-colors ${colMenuOpen ? 'bg-field-50 border-field-300 text-field-800' : 'border-soil-200 text-soil-500 hover:bg-soil-50 hover:text-soil-700'}`}>
                  <GearIcon />
                  <span className="hidden sm:inline">Kolumny</span>
                </button>
                {colMenuOpen && (
                  <div className="absolute right-0 top-full mt-1 z-50 bg-white rounded-card shadow-lg border border-soil-200 p-3 w-56 max-h-72 overflow-y-auto">
                    <p className="text-[10px] text-soil-400 font-body uppercase tracking-wider mb-2">Widoczne kolumny</p>
                    {ALL_COLUMNS.filter(c => !c.locked).map(col => (
                      <label key={col.key} className="flex items-center gap-2 py-1.5 cursor-pointer hover:bg-soil-50 px-1 rounded">
                        <input type="checkbox" checked={isColVisible(col.key)} onChange={() => toggleColumn(col.key)}
                          className="w-3.5 h-3.5 rounded border-soil-300 text-field-700 focus:ring-field-500" />
                        <span className="text-sm font-body text-soil-700">{col.label}</span>
                      </label>
                    ))}
                    <div className="mt-2 pt-2 border-t border-soil-100">
                      <button onClick={() => { const def = new Set(ALL_COLUMNS.filter(c => c.defaultVisible).map(c => c.key)); setVisibleCols(def); saveColumnPrefs(def); }}
                        className="text-xs text-field-700 font-body hover:underline">Przywroc domyslne</button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Divider */}
            <div className="w-px h-5 bg-soil-200 mx-0.5 hidden sm:block" />

            {/* Selection toggle */}
            <button onClick={() => { setSelectionMode(!selectionMode); if (selectionMode) clearSelection(); }}
              className={`px-2.5 py-1.5 text-xs font-body rounded-button border transition-colors ${selectionMode ? 'bg-field-50 border-field-400 text-field-800' : 'border-soil-200 text-soil-500 hover:bg-soil-50 hover:text-soil-700'}`}>
              {selectionMode ? 'Anuluj' : 'Zaznacz'}
            </button>

            {/* View modes */}
            <div className="flex items-center bg-soil-100 rounded-lg p-0.5 gap-0.5">
              {([['list', ListIcon], ['grid', GridIcon], ['split', SplitIcon], ['map', MapIcon]] as const).map(([m, Icon]) => (
                <button key={m} onClick={() => setViewMode(m)}
                  className={`p-1.5 rounded-md transition-all ${m === 'split' ? 'hidden lg:block' : ''} ${viewMode === m ? 'bg-white shadow-sm' : 'hover:bg-soil-200'}`}
                  title={m === 'list' ? 'Lista' : m === 'grid' ? 'Kafelki' : m === 'split' ? 'Dzielony' : 'Mapa'}>
                  <Icon active={viewMode === m} />
                </button>
              ))}
            </div>

            {/* Divider */}
            <div className="w-px h-5 bg-soil-200 mx-0.5 hidden sm:block" />

            {/* Actions */}
            <Link href="/fields/import-gml" className="px-2.5 py-1.5 border border-soil-200 text-soil-500 text-xs font-medium rounded-button hover:bg-soil-50 hover:text-soil-700 transition-colors font-body hidden sm:inline-flex items-center gap-1">
              <svg width="12" height="12" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M7 1v8M3 5l4-4 4 4" /><path d="M1 10v2a1 1 0 001 1h10a1 1 0 001-1v-2" /></svg>
              GML
            </Link>
            <Link href="/fields/new" className="px-2.5 py-1.5 bg-field-700 hover:bg-field-800 text-white text-xs font-medium rounded-button transition-colors font-body">+ Dodaj</Link>
          </div>
        </div>

        {/* Mobile stats row (shown only on small screens) */}
        <div className="flex sm:hidden items-center gap-2 mt-2 pt-2 border-t border-soil-100 text-[10px] font-body text-soil-500 overflow-x-auto">
          <span className="inline-flex items-center gap-1 bg-soil-50 px-2 py-0.5 rounded-full shrink-0">
            <span className="font-mono font-bold text-soil-800">{filteredFields.length}</span> pol &middot; <span className="font-mono font-bold text-soil-800">{stats.totalHa.toFixed(2)}</span> ha
          </span>
          <span className="inline-flex items-center gap-1 bg-soil-50 px-2 py-0.5 rounded-full shrink-0">
            pH <span className={`font-mono font-bold ${stats.avgPh >= 6.0 ? 'text-field-700' : 'text-amber-600'}`}>{stats.avgPh > 0 ? stats.avgPh.toFixed(1) : '—'}</span>
          </span>
          <span className="inline-flex items-center gap-1 bg-soil-50 px-2 py-0.5 rounded-full shrink-0">
            <span className="font-mono font-bold text-field-700">{stats.activePlans}</span>/{stats.totalPlans}
          </span>
        </div>
      </div>

      {/* ================================================================ */}
      {/* SELECTION BAR (slim, only when active)                           */}
      {/* ================================================================ */}
      {selectionMode && (
        <div className="flex items-center gap-2 px-4 py-2 bg-field-50 border border-field-200 rounded-card text-xs animate-fade-in-up">
          <input type="checkbox"
            checked={selectedIds.size === filteredFields.length && filteredFields.length > 0}
            onChange={() => selectedIds.size === filteredFields.length ? setSelectedIds(new Set()) : selectAll()}
            className="w-3.5 h-3.5 rounded border-soil-300 text-field-700 focus:ring-field-500" />
          <span className="font-body text-soil-700">{selectedIds.size > 0 ? `Zaznaczono ${selectedIds.size}` : 'Zaznacz pola'}</span>
          {selectedIds.size > 0 && (
            <div className="flex items-center gap-1.5 ml-auto flex-wrap">
              <button className="px-2.5 py-1 font-medium font-body bg-white border border-soil-200 rounded-button text-soil-700 hover:bg-soil-50 transition-colors">Zmien gosp.</button>
              <button className="px-2.5 py-1 font-medium font-body bg-white border border-soil-200 rounded-button text-soil-700 hover:bg-soil-50 transition-colors">Plan nawozowy</button>
              <button className="px-2.5 py-1 font-medium font-body bg-white border border-soil-200 rounded-button text-soil-700 hover:bg-soil-50 transition-colors">Badanie gleby</button>
              <button className="px-2.5 py-1 font-medium font-body bg-white border border-red-200 rounded-button text-red-600 hover:bg-red-50 transition-colors">Archiwizuj</button>
              <button onClick={handleDeleteClick} className="px-2.5 py-1 font-medium font-body bg-red-600 border border-red-600 rounded-button text-white hover:bg-red-700 transition-colors">Usuń</button>
            </div>
          )}
        </div>
      )}

      {/* ================================================================ */}
      {/* MAIN CONTENT                                                     */}
      {/* ================================================================ */}
      <div className={viewMode === 'split' ? 'grid grid-cols-1 lg:grid-cols-2 gap-6' : ''}>

        {/* ---------- LIST VIEW (table) ---------- */}
        {showList && viewMode === 'list' && (
          <div className="bg-white rounded-card shadow-card overflow-hidden animate-fade-in-up relative">
            {/* Scroll shadow + arrow: left */}
            {canScrollLeft && (
              <div className="absolute left-0 top-0 bottom-0 z-10 flex items-center pointer-events-none" style={{ width: 48 }}>
                <div className="absolute inset-0 bg-gradient-to-r from-white via-white/80 to-transparent" />
                <button onClick={() => scrollTable('left')} className="relative pointer-events-auto ml-1 w-7 h-7 rounded-full bg-white shadow-md border border-soil-200 flex items-center justify-center text-soil-500 hover:text-soil-800 hover:shadow-lg transition-all">
                  <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M10 4l-4 4 4 4" /></svg>
                </button>
              </div>
            )}
            {/* Scroll shadow + arrow: right */}
            {canScrollRight && (
              <div className="absolute right-0 top-0 bottom-0 z-10 flex items-center justify-end pointer-events-none" style={{ width: 48 }}>
                <div className="absolute inset-0 bg-gradient-to-l from-white via-white/80 to-transparent" />
                <button onClick={() => scrollTable('right')} className="relative pointer-events-auto mr-1 w-7 h-7 rounded-full bg-white shadow-md border border-soil-200 flex items-center justify-center text-soil-500 hover:text-soil-800 hover:shadow-lg transition-all">
                  <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M6 4l4 4-4 4" /></svg>
                </button>
              </div>
            )}
            <div ref={tableScrollRef} className="overflow-x-auto" onScroll={updateScrollIndicators}>
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-soil-100 bg-soil-50/70">
                    {selectionMode && <th className="px-3 py-3 w-10"><input type="checkbox" checked={selectedIds.size === filteredFields.length && filteredFields.length > 0} onChange={() => selectedIds.size === filteredFields.length ? setSelectedIds(new Set()) : selectAll()} className="w-4 h-4 rounded border-soil-300 text-field-700 focus:ring-field-500" /></th>}
                    {isColVisible('color') && <th className="px-3 py-3 w-6"></th>}
                    {isColVisible('name') && <th className="px-3 py-3 text-left font-medium text-soil-600 font-body cursor-pointer select-none hover:text-soil-800" onClick={() => handleSort('name')}>Nazwa <SortArrows dir={sortKey === 'name' ? sortDir : undefined} /></th>}
                    {isColVisible('farm') && selectedFarmId === 'all' && <th className="px-3 py-3 text-left font-medium text-soil-600 font-body cursor-pointer select-none hover:text-soil-800" onClick={() => handleSort('farm')}>Gospodarstwo <SortArrows dir={sortKey === 'farm' ? sortDir : undefined} /></th>}
                    {isColVisible('area_ha') && <th className="px-3 py-3 text-right font-medium text-soil-600 font-body cursor-pointer select-none hover:text-soil-800" onClick={() => handleSort('area_ha')}>Pow. <SortArrows dir={sortKey === 'area_ha' ? sortDir : undefined} /></th>}
                    {isColVisible('crop') && <th className="px-3 py-3 text-left font-medium text-soil-600 font-body cursor-pointer select-none hover:text-soil-800" onClick={() => handleSort('crop')}>Aktualna <SortArrows dir={sortKey === 'crop' ? sortDir : undefined} /></th>}
                    {isColVisible('crop_variety') && <th className="px-3 py-3 text-left font-medium text-soil-600 font-body cursor-pointer select-none hover:text-soil-800">Odmiana</th>}
                    {isColVisible('soil_type') && <th className="px-3 py-3 text-left font-medium text-soil-600 font-body cursor-pointer select-none hover:text-soil-800" onClick={() => handleSort('soil_type')}>Gleba <SortArrows dir={sortKey === 'soil_type' ? sortDir : undefined} /></th>}
                    {isColVisible('previous_crop') && <th className="px-3 py-3 text-left font-medium text-soil-600 font-body cursor-pointer select-none hover:text-soil-800" onClick={() => handleSort('previous_crop')}>Poprzednia <SortArrows dir={sortKey === 'previous_crop' ? sortDir : undefined} /></th>}
                    {isColVisible('planned_crop') && <th className="px-3 py-3 text-left font-medium text-soil-600 font-body cursor-pointer select-none hover:text-soil-800" onClick={() => handleSort('planned_crop')}>Planowana <SortArrows dir={sortKey === 'planned_crop' ? sortDir : undefined} /></th>}
                    {isColVisible('dzialka') && <th className="px-3 py-3 text-left font-medium text-soil-600 font-body cursor-pointer select-none hover:text-soil-800" onClick={() => handleSort('dzialka')}>Dzialka <SortArrows dir={sortKey === 'dzialka' ? sortDir : undefined} /></th>}
                    {isColVisible('powiat') && <th className="px-3 py-3 text-left font-medium text-soil-600 font-body cursor-pointer select-none hover:text-soil-800" onClick={() => handleSort('powiat')}>Powiat <SortArrows dir={sortKey === 'powiat' ? sortDir : undefined} /></th>}
                    {isColVisible('gmina') && <th className="px-3 py-3 text-left font-medium text-soil-600 font-body cursor-pointer select-none hover:text-soil-800" onClick={() => handleSort('gmina')}>Gmina <SortArrows dir={sortKey === 'gmina' ? sortDir : undefined} /></th>}
                    {isColVisible('obreb') && <th className="px-3 py-3 text-left font-medium text-soil-600 font-body cursor-pointer select-none hover:text-soil-800" onClick={() => handleSort('obreb')}>Obreb <SortArrows dir={sortKey === 'obreb' ? sortDir : undefined} /></th>}
                    {isColVisible('teryt') && <th className="px-3 py-3 text-left font-medium text-soil-600 font-body cursor-pointer select-none hover:text-soil-800" onClick={() => handleSort('teryt')}>TERYT <SortArrows dir={sortKey === 'teryt' ? sortDir : undefined} /></th>}
                    {isColVisible('ph') && <th className="px-3 py-3 text-center font-medium text-soil-600 font-body cursor-pointer select-none hover:text-soil-800" onClick={() => handleSort('ph')}>pH <SortArrows dir={sortKey === 'ph' ? sortDir : undefined} /></th>}
                    {isColVisible('organic_matter') && <th className="px-3 py-3 text-center font-medium text-soil-600 font-body">Mat. org.</th>}
                    {isColVisible('phosphorus') && <th className="px-3 py-3 text-center font-medium text-soil-600 font-body">P</th>}
                    {isColVisible('potassium') && <th className="px-3 py-3 text-center font-medium text-soil-600 font-body">K</th>}
                    {isColVisible('magnesium') && <th className="px-3 py-3 text-center font-medium text-soil-600 font-body">Mg</th>}
                    {isColVisible('plan') && <th className="px-3 py-3 text-center font-medium text-soil-600 font-body cursor-pointer select-none hover:text-soil-800" onClick={() => handleSort('plan')}>Plan <SortArrows dir={sortKey === 'plan' ? sortDir : undefined} /></th>}
                    {isColVisible('health') && <th className="px-3 py-3 text-center font-medium text-soil-600 font-body cursor-pointer select-none hover:text-soil-800" onClick={() => handleSort('health')}>Kondycja <SortArrows dir={sortKey === 'health' ? sortDir : undefined} /></th>}
                  </tr>
                </thead>
                <tbody>
                  {filteredFields.map((field) => {
                    const soil = soilResults.find(s => s.field_id === field.id);
                    const plan = plans.find(p => p.field_id === field.id);
                    const health = soil ? getSoilHealthScore(soil.ph_kcl, soil.organic_matter_pct, soil.cec_cmol) : null;
                    const isSel = selectedIds.has(field.id);
                    return (
                      <tr key={field.id} onClick={() => handleFieldNav(field.id)}
                        onMouseEnter={() => setHighlightFieldId(field.id)}
                        onMouseLeave={() => setHighlightFieldId(null)}
                        className={`border-b border-soil-50 cursor-pointer transition-colors ${isSel ? 'bg-field-50' : 'hover:bg-soil-50'}`}>
                        {selectionMode && <td className="px-3 py-3" onClick={e => e.stopPropagation()}><input type="checkbox" checked={isSel} onChange={() => toggleSelect(field.id)} className="w-4 h-4 rounded border-soil-300 text-field-700 focus:ring-field-500" /></td>}
                        {isColVisible('color') && <td className="px-3 py-3"><div className="w-3 h-8 rounded-full" style={{ backgroundColor: field.color }} /></td>}
                        {isColVisible('name') && <td className="px-3 py-3"><p className="font-body font-semibold text-soil-900">{field.name}</p>{isColVisible('crop_variety') ? null : <p className="text-xs text-soil-400 font-body">{field.crop_variety}</p>}</td>}
                        {isColVisible('farm') && selectedFarmId === 'all' && <td className="px-3 py-3 text-soil-500 font-body text-xs">{getFarmName(field.farm_id, farms)}</td>}
                        {isColVisible('area_ha') && <td className="px-3 py-3 text-right font-mono font-semibold text-soil-800">{field.area_ha.toFixed(2)} <span className="text-xs font-normal text-soil-400">ha</span></td>}
                        {isColVisible('crop') && <td className="px-3 py-3 text-soil-700 font-body">{field.crop}</td>}
                        {isColVisible('crop_variety') && <td className="px-3 py-3 text-soil-500 font-body text-xs">{field.crop_variety}</td>}
                        {isColVisible('soil_type') && <td className="px-3 py-3 text-soil-500 font-body text-xs">{field.soil_type}</td>}
                        {isColVisible('previous_crop') && <td className="px-3 py-3 text-soil-500 font-body text-xs">{field.previous_crop}</td>}
                        {isColVisible('planned_crop') && <td className="px-3 py-3 text-soil-500 font-body text-xs">{field.planned_crop ?? '—'}</td>}
                        {isColVisible('dzialka') && <td className="px-3 py-3 text-soil-600 font-mono text-xs">{field.parcels?.length ? (field.parcels.length <= 3 ? field.parcels.map(p => p.number).join(', ') : `${field.parcels[0].number} +${field.parcels.length - 1}`) : '—'}</td>}
                        {isColVisible('powiat') && <td className="px-3 py-3 text-soil-500 font-body text-xs">{field.parcels?.length ? [...new Set(field.parcels.map(p => p.powiat))].join(', ') : '—'}</td>}
                        {isColVisible('gmina') && <td className="px-3 py-3 text-soil-500 font-body text-xs">{field.parcels?.length ? [...new Set(field.parcels.map(p => p.gmina))].join(', ') : '—'}</td>}
                        {isColVisible('obreb') && <td className="px-3 py-3 text-soil-500 font-body text-xs">{field.parcels?.length ? [...new Set(field.parcels.map(p => p.obreb))].join(', ') : '—'}</td>}
                        {isColVisible('teryt') && <td className="px-3 py-3 text-soil-600 font-mono text-xs">{field.parcels?.length ? [...new Set(field.parcels.map(p => p.teryt))].join(', ') : '—'}</td>}
                        {isColVisible('ph') && <td className="px-3 py-3 text-center">{soil ? <span className={`font-mono font-semibold text-sm ${getPhColor(soil.ph_kcl)}`}>{soil.ph_kcl}</span> : <span className="text-soil-300">—</span>}</td>}
                        {isColVisible('organic_matter') && <td className="px-3 py-3 text-center font-mono text-xs text-soil-700">{soil ? `${soil.organic_matter_pct}%` : '—'}</td>}
                        {isColVisible('phosphorus') && <td className="px-3 py-3 text-center font-mono text-xs text-soil-700">{soil ? soil.phosphorus_mg : '—'}</td>}
                        {isColVisible('potassium') && <td className="px-3 py-3 text-center font-mono text-xs text-soil-700">{soil ? soil.potassium_mg : '—'}</td>}
                        {isColVisible('magnesium') && <td className="px-3 py-3 text-center font-mono text-xs text-soil-700">{soil ? soil.magnesium_mg : '—'}</td>}
                        {isColVisible('plan') && <td className="px-3 py-3 text-center">{plan ? <Badge variant={plan.status === 'active' ? 'success' : plan.status === 'draft' ? 'warning' : 'neutral'} size="sm">{plan.status === 'active' ? 'Aktywny' : plan.status === 'draft' ? 'Szkic' : 'Wykonany'}</Badge> : <span className="text-soil-300 text-xs">—</span>}</td>}
                        {isColVisible('health') && <td className="px-3 py-3">{health !== null ? <div className="w-16 mx-auto"><ProgressBar value={health} max={100} color={getSoilHealthColor(health)} size="sm" /></div> : <span className="text-soil-300 text-xs block text-center">—</span>}</td>}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            {filteredFields.length === 0 && (
              <div className="text-center py-12"><p className="text-soil-400 font-body text-sm">Brak pol pasujacych do filtrow</p><button onClick={() => setFilters({ crop: 'all', previousCrop: 'all', plannedCrop: 'all', soilType: 'all', planStatus: 'all', phRange: 'all', phosphorusClass: 'all', potassiumClass: 'all', magnesiumClass: 'all', powiat: 'all', gmina: 'all', obreb: 'all' })} className="text-field-700 text-sm font-body mt-2 hover:underline">Wyczysc filtry</button></div>
            )}
          </div>
        )}

        {/* ---------- GRID (cards with mini-map) ---------- */}
        {viewMode === 'grid' && (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filteredFields.map((field, index) => {
              const soil = soilResults.find(s => s.field_id === field.id);
              const plan = plans.find(p => p.field_id === field.id);
              const needsAttention = soil != null && (soil.ph_kcl < 5.5 || soil.organic_matter_pct < 1.5);
              const healthScore = soil ? getSoilHealthScore(soil.ph_kcl, soil.organic_matter_pct, soil.cec_cmol) : null;
              const isSel = selectedIds.has(field.id);
              const mf = mapFields.find(m => m.id === field.id);
              return (
                <div key={field.id} className="relative">
                  {selectionMode && <div className="absolute top-3 left-3 z-20" onClick={e => e.stopPropagation()}><input type="checkbox" checked={isSel} onChange={() => toggleSelect(field.id)} className="w-4 h-4 rounded border-soil-300 text-field-700 focus:ring-field-500 bg-white shadow-sm" /></div>}
                  <Card hover onClick={() => handleFieldNav(field.id)} padding="none"
                    className={`h-full animate-fade-in-up overflow-hidden ${isSel ? 'ring-2 ring-field-400 bg-field-50/30' : ''}`}
                    style={{ animationDelay: `${index * 50}ms` } as React.CSSProperties}>
                    {/* Mini-map thumbnail */}
                    {mapboxToken && mf?.boundary ? (
                      <div className="h-36 w-full relative">
                        <FieldMiniMap
                          accessToken={mapboxToken}
                          boundary={mf.boundary}
                          color={field.color}
                          center={[mf.centroid?.longitude ?? 16.9252, mf.centroid?.latitude ?? 52.4064]}
                          className="h-36"
                        />
                        <div className="absolute top-2 right-2 bg-white/90 backdrop-blur-sm px-2 py-0.5 rounded-full shadow-sm">
                          <span className="text-xs font-mono font-bold text-soil-800">{field.area_ha.toFixed(2)} ha</span>
                        </div>
                      </div>
                    ) : (
                      <div className="h-24 w-full bg-gradient-to-br from-field-100 to-field-50 flex items-center justify-center">
                        <div className="w-10 h-10 rounded-full bg-field-200/60 flex items-center justify-center">
                          <MapIcon active={false} />
                        </div>
                      </div>
                    )}
                    {/* Card content */}
                    <div className="p-4">
                      <div className="flex items-start gap-3 mb-3">
                        <div className="w-2.5 h-10 rounded-full shrink-0" style={{ backgroundColor: field.color }} />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h3 className="font-body font-semibold text-soil-900 truncate">{field.name}</h3>
                            {needsAttention && <Badge variant="warning" size="sm">Uwaga</Badge>}
                            {operatingMode === 'copilot' && needsAttention && <Badge variant="info" size="sm">AI</Badge>}
                          </div>
                          <p className="text-sm text-soil-500 font-body truncate">{field.crop} &middot; {field.crop_variety}</p>
                          {selectedFarmId === 'all' && <p className="text-[10px] text-soil-400 font-body mt-0.5">{getFarmName(field.farm_id, farms)}</p>}
                          {field.parcels?.length ? <p className="text-[10px] text-soil-400 font-body mt-0.5">Gm. {getParcelsSummary(field.parcels).gminaDisplay} · Dz. {getParcelsSummary(field.parcels).dzialkaDisplay}</p> : null}
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-3 pt-3 border-t border-soil-100">
                        <div><span className="text-[10px] text-soil-400 font-body uppercase tracking-wider">Gleba</span><p className="text-xs text-soil-600 font-body">{field.soil_type}</p></div>
                        {operatingMode !== 'auto-pilot' && <div><span className="text-[10px] text-soil-400 font-body uppercase tracking-wider">Poprzednia</span><p className="text-xs text-soil-600 font-body">{field.previous_crop}</p></div>}
                        {field.planned_crop && <div><span className="text-[10px] text-soil-400 font-body uppercase tracking-wider">Planowana</span><p className="text-xs text-soil-600 font-body">{field.planned_crop}</p></div>}
                        {soil && <div><span className="text-[10px] text-soil-400 font-body uppercase tracking-wider">pH KCl</span><p className={`text-sm font-mono font-semibold ${getPhColor(soil.ph_kcl)}`}>{soil.ph_kcl}</p></div>}
                        {plan && <div><span className="text-[10px] text-soil-400 font-body uppercase tracking-wider">Plan</span><div className="mt-0.5"><Badge variant={plan.status === 'active' ? 'success' : plan.status === 'draft' ? 'warning' : 'neutral'} size="sm">{plan.status === 'active' ? 'Aktywny' : plan.status === 'draft' ? 'Szkic' : 'Wykonany'}</Badge></div></div>}
                        {operatingMode === 'agronom' && soil && (<><div><span className="text-[10px] text-soil-400 font-body uppercase tracking-wider">Materia org.</span><p className="text-xs font-mono text-soil-700">{soil.organic_matter_pct}%</p></div><div><span className="text-[10px] text-soil-400 font-body uppercase tracking-wider">P / K / Mg</span><p className="text-xs font-mono text-soil-700">{soil.phosphorus_mg}/{soil.potassium_mg}/{soil.magnesium_mg}</p></div></>)}
                      </div>
                      {healthScore !== null && <div className="mt-3 pt-3 border-t border-soil-100"><ProgressBar value={healthScore} max={100} color={getSoilHealthColor(healthScore)} size="sm" showLabel label="Kondycja" /></div>}
                    </div>
                  </Card>
                </div>
              );
            })}
            {filteredFields.length === 0 && <div className="col-span-full text-center py-12"><p className="text-soil-400 font-body text-sm">Brak pol pasujacych do filtrow</p></div>}
          </div>
        )}

        {/* ---------- SPLIT (compact cards, no mini-map) ---------- */}
        {viewMode === 'split' && showList && (
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 auto-rows-max">
            {filteredFields.map((field, index) => {
              const soil = soilResults.find(s => s.field_id === field.id);
              const plan = plans.find(p => p.field_id === field.id);
              const needsAttention = soil != null && (soil.ph_kcl < 5.5 || soil.organic_matter_pct < 1.5);
              const healthScore = soil ? getSoilHealthScore(soil.ph_kcl, soil.organic_matter_pct, soil.cec_cmol) : null;
              const isHl = highlightFieldId === field.id;
              const isSel = selectedIds.has(field.id);
              return (
                <div key={field.id} className="relative">
                  {selectionMode && <div className="absolute top-3 left-3 z-10" onClick={e => e.stopPropagation()}><input type="checkbox" checked={isSel} onChange={() => toggleSelect(field.id)} className="w-4 h-4 rounded border-soil-300 text-field-700 focus:ring-field-500 bg-white shadow-sm" /></div>}
                  <Card hover onClick={() => handleFieldNav(field.id)}
                    className={`h-full animate-fade-in-up ${isHl ? 'ring-2 ring-field-500 ring-offset-2' : ''} ${isSel ? 'ring-2 ring-field-400 bg-field-50/30' : ''}`}
                    style={{ animationDelay: `${index * 50}ms` } as React.CSSProperties}>
                    <div className="flex items-start gap-3 mb-3">
                      <div className="w-2.5 h-12 rounded-full shrink-0" style={{ backgroundColor: field.color }} />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="font-body font-semibold text-soil-900 truncate">{field.name}</h3>
                          {needsAttention && <Badge variant="warning" size="sm">Uwaga</Badge>}
                          {operatingMode === 'copilot' && needsAttention && <Badge variant="info" size="sm">AI</Badge>}
                        </div>
                        <p className="text-sm text-soil-500 font-body truncate">{field.crop} &middot; {field.crop_variety}</p>
                        {selectedFarmId === 'all' && <p className="text-[10px] text-soil-400 font-body mt-0.5">{getFarmName(field.farm_id, farms)}</p>}
                        {field.parcels?.length ? <p className="text-[10px] text-soil-400 font-body mt-0.5">Gm. {getParcelsSummary(field.parcels).gminaDisplay} · Dz. {getParcelsSummary(field.parcels).dzialkaDisplay}</p> : null}
                      </div>
                      <span className="text-lg font-mono font-bold text-soil-800 shrink-0">{field.area_ha.toFixed(2)} <span className="text-sm font-normal text-soil-400">ha</span></span>
                    </div>
                    <div className="grid grid-cols-2 gap-3 pt-3 border-t border-soil-100">
                      <div><span className="text-[10px] text-soil-400 font-body uppercase tracking-wider">Gleba</span><p className="text-xs text-soil-600 font-body">{field.soil_type}</p></div>
                      {operatingMode !== 'auto-pilot' && <div><span className="text-[10px] text-soil-400 font-body uppercase tracking-wider">Poprzednia</span><p className="text-xs text-soil-600 font-body">{field.previous_crop}</p></div>}
                      {field.planned_crop && <div><span className="text-[10px] text-soil-400 font-body uppercase tracking-wider">Planowana</span><p className="text-xs text-soil-600 font-body">{field.planned_crop}</p></div>}
                      {soil && <div><span className="text-[10px] text-soil-400 font-body uppercase tracking-wider">pH KCl</span><p className={`text-sm font-mono font-semibold ${getPhColor(soil.ph_kcl)}`}>{soil.ph_kcl}</p></div>}
                      {plan && <div><span className="text-[10px] text-soil-400 font-body uppercase tracking-wider">Plan</span><div className="mt-0.5"><Badge variant={plan.status === 'active' ? 'success' : plan.status === 'draft' ? 'warning' : 'neutral'} size="sm">{plan.status === 'active' ? 'Aktywny' : plan.status === 'draft' ? 'Szkic' : 'Wykonany'}</Badge></div></div>}
                      {operatingMode === 'agronom' && soil && (<><div><span className="text-[10px] text-soil-400 font-body uppercase tracking-wider">Materia org.</span><p className="text-xs font-mono text-soil-700">{soil.organic_matter_pct}%</p></div><div><span className="text-[10px] text-soil-400 font-body uppercase tracking-wider">P / K / Mg</span><p className="text-xs font-mono text-soil-700">{soil.phosphorus_mg}/{soil.potassium_mg}/{soil.magnesium_mg}</p></div></>)}
                    </div>
                    {healthScore !== null && <div className="mt-3 pt-3 border-t border-soil-100"><ProgressBar value={healthScore} max={100} color={getSoilHealthColor(healthScore)} size="sm" showLabel label="Kondycja" /></div>}
                  </Card>
                </div>
              );
            })}
            {filteredFields.length === 0 && <div className="col-span-full text-center py-12"><p className="text-soil-400 font-body text-sm">Brak pol pasujacych do filtrow</p></div>}
          </div>
        )}

        {/* ---------- MAP ---------- */}
        {showMap && (
          <div className={`rounded-card overflow-hidden shadow-card animate-fade-in-up ${viewMode === 'map' ? 'h-[600px]' : 'h-[500px] lg:h-auto lg:min-h-[500px] sticky top-6'}`} style={{ animationDelay: '100ms' } as React.CSSProperties}>
            {mapboxToken ? (
              <FieldMap accessToken={mapboxToken} fields={mapFields}
                center={(() => {
                  // Try to use centroid from first field, otherwise default to center of Poland
                  const firstField = filteredByFarmFields[0];
                  if (firstField?.centroid) {
                    return [firstField.centroid.longitude, firstField.centroid.latitude];
                  }
                  return [16.9252, 52.4064]; // Default: center of Poland
                })()}
                zoom={12} onFieldClick={(id) => setHighlightFieldId(id)} className="w-full h-full" />
            ) : (
              <div className="w-full h-full bg-soil-100 flex items-center justify-center">
                <div className="text-center p-6"><div className="w-16 h-16 mx-auto bg-soil-200 rounded-full flex items-center justify-center mb-3"><MapIcon active={false} /></div><p className="text-sm text-soil-500 font-body">Brak tokenu Mapbox</p><p className="text-xs text-soil-400 font-body mt-1">NEXT_PUBLIC_MAPBOX_TOKEN w .env.local</p></div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* ================================================================ */}
      {/* DELETE CONFIRMATION DIALOG                                       */}
      {/* ================================================================ */}
      {deleteDialogOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 backdrop-blur-sm animate-fade-in-up" onClick={() => setDeleteDialogOpen(false)}>
          <div className="bg-white rounded-card shadow-lg max-w-md w-full mx-4 p-6" onClick={e => e.stopPropagation()}>
            {deleteBlockedFields.length > 0 ? (
              <>
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 rounded-full bg-amber-50 flex items-center justify-center shrink-0">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#d97706" strokeWidth="2" strokeLinecap="round"><path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" /><line x1="12" y1="9" x2="12" y2="13" /><line x1="12" y1="17" x2="12.01" y2="17" /></svg>
                  </div>
                  <div>
                    <h3 className="text-base font-display font-semibold text-soil-900">Nie mozna usunac</h3>
                    <p className="text-sm text-soil-500 font-body">Niektore pola maja powiazane dane</p>
                  </div>
                </div>
                <div className="space-y-2 mb-5 max-h-48 overflow-y-auto">
                  {deleteBlockedFields.map(f => (
                    <div key={f.id} className="flex items-center gap-2 px-3 py-2 bg-amber-50 rounded-input text-sm">
                      <span className="font-body font-semibold text-soil-800">{f.name}</span>
                      <span className="text-soil-400 font-body">&mdash;</span>
                      <span className="text-amber-700 font-body text-xs">{f.reason}</span>
                    </div>
                  ))}
                </div>
                <p className="text-xs text-soil-500 font-body mb-5">Pola z wynikami badan, planami nawozenia lub planami zasiewow nie moga byc usuniete. Mozesz je zarchiwizowac.</p>
                <div className="flex items-center gap-3 justify-end">
                  <button onClick={() => setDeleteDialogOpen(false)} className="px-4 py-2 text-sm font-body font-medium text-soil-600 border border-soil-200 rounded-button hover:bg-soil-50 transition-colors">Anuluj</button>
                  <button onClick={() => { setDeleteDialogOpen(false); /* TODO: archive action */ }} className="px-4 py-2 text-sm font-body font-medium bg-amber-500 text-white rounded-button hover:bg-amber-600 transition-colors">Archiwizuj zamiast tego</button>
                </div>
              </>
            ) : (
              <>
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 rounded-full bg-red-50 flex items-center justify-center shrink-0">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#dc2626" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6" /><path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2" /><line x1="10" y1="11" x2="10" y2="17" /><line x1="14" y1="11" x2="14" y2="17" /></svg>
                  </div>
                  <div>
                    <h3 className="text-base font-display font-semibold text-soil-900">Usunac {selectedIds.size} {selectedIds.size === 1 ? 'pole' : selectedIds.size < 5 ? 'pola' : 'pol'}?</h3>
                    <p className="text-sm text-soil-500 font-body">Tej operacji nie mozna cofnac</p>
                  </div>
                </div>
                <div className="space-y-1 mb-5 max-h-48 overflow-y-auto">
                  {[...selectedIds].map(fid => {
                    const f = enrichedAllFields.find(ff => ff.id === fid);
                    return f ? (
                      <div key={fid} className="flex items-center gap-2 px-3 py-1.5 text-sm">
                        <div className="w-2 h-6 rounded-full shrink-0" style={{ backgroundColor: f.color }} />
                        <span className="font-body text-soil-800">{f.name}</span>
                        <span className="text-soil-400 font-body text-xs ml-auto">{f.area_ha.toFixed(2)} ha</span>
                      </div>
                    ) : null;
                  })}
                </div>
                <div className="flex items-center gap-3 justify-end">
                  <button onClick={() => setDeleteDialogOpen(false)} className="px-4 py-2 text-sm font-body font-medium text-soil-600 border border-soil-200 rounded-button hover:bg-soil-50 transition-colors">Anuluj</button>
                  <button onClick={handleDeleteConfirm} className="px-4 py-2 text-sm font-body font-medium bg-red-600 text-white rounded-button hover:bg-red-700 transition-colors">Usun na zawsze</button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
