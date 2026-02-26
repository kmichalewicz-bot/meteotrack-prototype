'use client';

import { useState } from 'react';
import { Badge } from '@/components/ui/badge';
import type { CropTypeConfig, CropVarietyConfig, CropGroup } from '@/lib/mock-data/types';

const MONTH_NAMES = ['Sty', 'Lut', 'Mar', 'Kwi', 'Maj', 'Cze', 'Lip', 'Sie', 'Wrz', 'Paz', 'Lis', 'Gru'];
const GROUP_LABELS: Record<CropGroup, string> = {
  cereals: 'Zboze',
  oilseeds: 'Oleiste',
  root_crops: 'Okopowe',
  legumes: 'Straczkowe',
  grasses: 'Trawy',
  other: 'Inne',
};

const inputClasses =
  'w-full px-3 py-2.5 rounded-input border border-soil-200 bg-white text-soil-900 font-body text-sm focus:ring-2 focus:ring-field-300 focus:border-field-500 outline-none transition-colors';

const labelClasses = 'text-sm font-medium text-soil-700 font-body mb-1.5 block';

interface CropRowProps {
  crop: CropTypeConfig;
  onUpdate: (crop: CropTypeConfig) => void;
  onDelete: (id: string) => void;
}

export function CropRow({ crop, onUpdate, onDelete }: CropRowProps) {
  const [expanded, setExpanded] = useState(false);
  const [editing, setEditing] = useState(false);
  const [editData, setEditData] = useState(crop);
  const [addingVariety, setAddingVariety] = useState(false);
  const [newVariety, setNewVariety] = useState({ name: '', breeder: '', yearRegistered: '' });

  const handleSave = () => {
    onUpdate(editData);
    setEditing(false);
  };

  const handleCancel = () => {
    setEditData(crop);
    setEditing(false);
  };

  const handleToggleActive = () => {
    onUpdate({ ...crop, isActive: !crop.isActive });
  };

  const handleAddVariety = () => {
    if (!newVariety.name.trim()) return;
    const variety: CropVarietyConfig = {
      id: `var-${Date.now()}`,
      name: newVariety.name.trim(),
      breeder: newVariety.breeder.trim() || undefined,
      yearRegistered: newVariety.yearRegistered ? parseInt(newVariety.yearRegistered) : undefined,
      isActive: true,
    };
    onUpdate({ ...crop, varieties: [...crop.varieties, variety] });
    setNewVariety({ name: '', breeder: '', yearRegistered: '' });
    setAddingVariety(false);
  };

  const handleToggleVariety = (varId: string) => {
    const updated = crop.varieties.map((v) =>
      v.id === varId ? { ...v, isActive: !v.isActive } : v,
    );
    onUpdate({ ...crop, varieties: updated });
  };

  const handleDeleteVariety = (varId: string) => {
    onUpdate({ ...crop, varieties: crop.varieties.filter((v) => v.id !== varId) });
  };

  const monthRange = (start: number, end: number) => {
    if (start < 1 || start > 12) return '-';
    const s = MONTH_NAMES[start - 1] ?? '?';
    const e = MONTH_NAMES[(end > 12 ? 12 : end) - 1] ?? '?';
    return `${s}-${e}`;
  };

  if (editing) {
    return (
      <tr>
        <td colSpan={7} className="px-4 py-3">
          <div className="bg-soil-50 border border-soil-200 rounded-lg p-4 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className={labelClasses}>Nazwa</label>
                <input
                  type="text"
                  value={editData.name}
                  onChange={(e) => setEditData({ ...editData, name: e.target.value })}
                  className={inputClasses}
                />
              </div>
              <div>
                <label className={labelClasses}>Grupa</label>
                <select
                  value={editData.group}
                  onChange={(e) => setEditData({ ...editData, group: e.target.value as CropGroup })}
                  className={inputClasses}
                >
                  {Object.entries(GROUP_LABELS).map(([k, v]) => (
                    <option key={k} value={k}>{v}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className={labelClasses}>Typ</label>
                <select
                  value={editData.isWinter ? 'winter' : 'spring'}
                  onChange={(e) => setEditData({ ...editData, isWinter: e.target.value === 'winter' })}
                  className={inputClasses}
                >
                  <option value="spring">Jary</option>
                  <option value="winter">Ozimy</option>
                </select>
              </div>
              <div>
                <label className={labelClasses}>Siew od (miesiac)</label>
                <select value={editData.sowingMonthStart} onChange={(e) => setEditData({ ...editData, sowingMonthStart: +e.target.value })} className={inputClasses}>
                  {MONTH_NAMES.map((m, i) => <option key={i} value={i + 1}>{m}</option>)}
                </select>
              </div>
              <div>
                <label className={labelClasses}>Siew do (miesiac)</label>
                <select value={editData.sowingMonthEnd} onChange={(e) => setEditData({ ...editData, sowingMonthEnd: +e.target.value })} className={inputClasses}>
                  {MONTH_NAMES.map((m, i) => <option key={i} value={i + 1}>{m}</option>)}
                </select>
              </div>
              <div>
                <label className={labelClasses}>Zbiory od (miesiac)</label>
                <select value={editData.harvestMonthStart} onChange={(e) => setEditData({ ...editData, harvestMonthStart: +e.target.value })} className={inputClasses}>
                  {MONTH_NAMES.map((m, i) => <option key={i} value={i + 1}>{m}</option>)}
                </select>
              </div>
              <div>
                <label className={labelClasses}>Zbiory do (miesiac)</label>
                <select value={editData.harvestMonthEnd} onChange={(e) => setEditData({ ...editData, harvestMonthEnd: +e.target.value })} className={inputClasses}>
                  {MONTH_NAMES.map((m, i) => <option key={i} value={i + 1}>{m}</option>)}
                </select>
              </div>
              <div>
                <label className={labelClasses}>Kolejnosc</label>
                <input type="number" value={editData.sortOrder} onChange={(e) => setEditData({ ...editData, sortOrder: +e.target.value })} className={`${inputClasses} font-mono`} />
              </div>
            </div>
            <div className="flex items-center gap-3">
              <button type="button" onClick={handleSave} className="px-5 py-2 bg-field-700 hover:bg-field-800 active:bg-field-900 text-white font-semibold text-sm rounded-button transition-colors font-body">Zapisz</button>
              <button type="button" onClick={handleCancel} className="px-5 py-2 border border-soil-200 text-soil-600 hover:bg-soil-50 text-sm font-medium rounded-button transition-colors font-body">Anuluj</button>
            </div>
          </div>
        </td>
      </tr>
    );
  }

  return (
    <>
      <tr className={`border-b border-soil-100 hover:bg-soil-50 transition-colors ${!crop.isActive ? 'opacity-50' : ''}`}>
        <td className="px-4 py-3">
          <button type="button" onClick={() => setExpanded(!expanded)} className="flex items-center gap-2 text-left">
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className={`transition-transform ${expanded ? 'rotate-90' : ''}`}>
              <path d="M4 2l4 4-4 4" />
            </svg>
            <span className="text-sm font-body font-medium text-soil-900">{crop.name}</span>
          </button>
        </td>
        <td className="px-4 py-3"><Badge variant="neutral" size="sm">{GROUP_LABELS[crop.group]}</Badge></td>
        <td className="px-4 py-3 text-sm font-body text-soil-600">{crop.isWinter ? 'Ozimy' : 'Jary'}</td>
        <td className="px-4 py-3 text-sm font-mono text-soil-600">{monthRange(crop.sowingMonthStart, crop.sowingMonthEnd)}</td>
        <td className="px-4 py-3 text-sm font-mono text-soil-600">{monthRange(crop.harvestMonthStart, crop.harvestMonthEnd)}</td>
        <td className="px-4 py-3">
          <button type="button" onClick={handleToggleActive} className={`w-9 h-5 rounded-full transition-colors relative ${crop.isActive ? 'bg-field-700' : 'bg-soil-300'}`}>
            <span className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${crop.isActive ? 'left-[18px]' : 'left-0.5'}`} />
          </button>
        </td>
        <td className="px-4 py-3">
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => setEditing(true)} className="text-xs font-body text-field-700 hover:text-field-900 transition-colors">Edytuj</button>
            <button type="button" onClick={() => onDelete(crop.id)} className="text-xs font-body text-red-600 hover:text-red-800 transition-colors">Usun</button>
          </div>
        </td>
      </tr>

      {expanded && (
        <tr>
          <td colSpan={7} className="px-4 py-3 bg-soil-50">
            <div className="pl-6 space-y-2">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-soil-500 uppercase tracking-wider font-body">Odmiany ({crop.varieties.length})</p>
                <button type="button" onClick={() => setAddingVariety(true)} className="text-xs font-body text-field-700 hover:text-field-900 transition-colors">+ Dodaj odmiane</button>
              </div>

              {crop.varieties.length === 0 && !addingVariety && (
                <p className="text-xs text-soil-400 font-body py-2">Brak zdefiniowanych odmian</p>
              )}

              {crop.varieties.map((v) => (
                <div key={v.id} className="flex items-center gap-4 py-1.5 border-b border-soil-100 last:border-0">
                  <span className="text-sm font-body text-soil-800 flex-1">{v.name}</span>
                  {v.breeder && <span className="text-xs font-body text-soil-500">{v.breeder}</span>}
                  {v.yearRegistered && <span className="text-xs font-mono text-soil-500">{v.yearRegistered}</span>}
                  <button type="button" onClick={() => handleToggleVariety(v.id)} className={`w-8 h-4 rounded-full transition-colors relative ${v.isActive ? 'bg-field-600' : 'bg-soil-300'}`}>
                    <span className={`absolute top-0.5 w-3 h-3 bg-white rounded-full shadow transition-transform ${v.isActive ? 'left-[14px]' : 'left-0.5'}`} />
                  </button>
                  <button type="button" onClick={() => handleDeleteVariety(v.id)} className="text-xs text-red-500 hover:text-red-700 font-body transition-colors">Usun</button>
                </div>
              ))}

              {addingVariety && (
                <div className="flex items-end gap-3 pt-2">
                  <div>
                    <label className={labelClasses}>Nazwa</label>
                    <input type="text" value={newVariety.name} onChange={(e) => setNewVariety({ ...newVariety, name: e.target.value })} placeholder="np. Artist" className={inputClasses} />
                  </div>
                  <div>
                    <label className={labelClasses}>Hodowca</label>
                    <input type="text" value={newVariety.breeder} onChange={(e) => setNewVariety({ ...newVariety, breeder: e.target.value })} placeholder="np. KWS" className={inputClasses} />
                  </div>
                  <div>
                    <label className={labelClasses}>Rok rejestracji</label>
                    <input type="number" value={newVariety.yearRegistered} onChange={(e) => setNewVariety({ ...newVariety, yearRegistered: e.target.value })} placeholder="2024" className={`${inputClasses} font-mono`} />
                  </div>
                  <button type="button" onClick={handleAddVariety} className="px-4 py-2.5 bg-field-700 hover:bg-field-800 text-white text-sm font-semibold rounded-button transition-colors font-body">Dodaj</button>
                  <button type="button" onClick={() => setAddingVariety(false)} className="px-4 py-2.5 border border-soil-200 text-soil-600 hover:bg-soil-50 text-sm font-medium rounded-button transition-colors font-body">Anuluj</button>
                </div>
              )}
            </div>
          </td>
        </tr>
      )}
    </>
  );
}
