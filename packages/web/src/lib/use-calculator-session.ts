'use client';

import { useState, useCallback, useEffect, useRef } from 'react';

const STORAGE_KEY = 'meteotrack:poznan-calculator-session';

export interface CalculatorSession {
  sessionId: string;
  step: 'assumptions' | 'samples' | 'fertilizers' | 'results';
  crop: string;
  plannedYield: string;
  labMethod: string;
  soilCategory: string;
  selectedFarmId: string;
  selectedFieldId: string;
  season: string;
  samples: Array<{ id: string; P: string; K: string; Mg: string; pH: string; soilCategory: string }>;
  yieldCorrections: { P: string; K: string; Mg: string };
  minerals: Array<{ name: string; dose: string; N: string; P2O5: string; K2O: string; MgO: string }>;
  /** If set, this session was loaded from a saved plan */
  editPlanId?: string;
  updatedAt: string;
}

function readSession(): CalculatorSession | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function writeSession(session: CalculatorSession | null) {
  if (typeof window === 'undefined') return;
  if (session === null) {
    localStorage.removeItem(STORAGE_KEY);
  } else {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
  }
}

export function useCalculatorSession() {
  const [session, setSession] = useState<CalculatorSession | null>(null);
  const [loaded, setLoaded] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Load session on mount
  useEffect(() => {
    setSession(readSession());
    setLoaded(true);
  }, []);

  // Auto-save with debounce
  const save = useCallback((patch: Partial<CalculatorSession>) => {
    setSession((prev) => {
      const next: CalculatorSession = {
        sessionId: prev?.sessionId ?? `session-${Date.now()}`,
        step: 'assumptions',
        crop: '',
        plannedYield: '',
        labMethod: 'egner',
        soilCategory: 'srednia',
        selectedFarmId: '',
        selectedFieldId: '',
        season: '2025/26',
        samples: [{ id: '', P: '', K: '', Mg: '', pH: '', soilCategory: 'srednia' }],
        yieldCorrections: { P: '0', K: '0', Mg: '0' },
        minerals: [],
        ...prev,
        ...patch,
        updatedAt: new Date().toISOString(),
      };
      // Debounced write to localStorage (300ms)
      if (debounceRef.current) clearTimeout(debounceRef.current);
      debounceRef.current = setTimeout(() => writeSession(next), 300);
      return next;
    });
  }, []);

  const clear = useCallback(() => {
    setSession(null);
    writeSession(null);
  }, []);

  return { session, loaded, save, clear };
}
