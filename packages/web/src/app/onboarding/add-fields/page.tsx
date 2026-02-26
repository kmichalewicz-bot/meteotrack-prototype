'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { Logo } from '@/components/auth/logo';
import { OnboardingStepper } from '@/components/onboarding/onboarding-stepper';

const steps = ['Witaj', 'Gospodarstwo', 'Pola', 'Plan', 'Gotowe'];
const cropOptions = ['Pszenica ozima', 'Pszenica jara', 'Rzepak ozimy', 'Kukurydza', 'Jeczmien ozimy', 'Jeczmien jary', 'Burak cukrowy', 'Ziemniaki', 'Zyto', 'Owies', 'Groch', 'Bobik', 'Lucerna', 'Trawa (TUZ)', 'Inne'];

interface FieldEntry { name: string; crop: string; area: string; }

export default function AddFieldsPage() {
  const router = useRouter(); const { isAuthenticated, isLoading } = useAuth();
  const [fields, setFields] = useState<FieldEntry[]>([{ name: '', crop: 'Pszenica ozima', area: '' }]);
  useEffect(() => { if (!isLoading && !isAuthenticated) router.replace('/login'); }, [isLoading, isAuthenticated, router]);

  const addField = () => setFields([...fields, { name: '', crop: 'Pszenica ozima', area: '' }]);
  const removeField = (i: number) => { if (fields.length <= 1) return; setFields(fields.filter((_, idx) => idx !== i)); };
  const updateField = (i: number, key: keyof FieldEntry, value: string) => { const u = [...fields]; u[i] = { ...u[i], [key]: value }; setFields(u); };

  if (isLoading || !isAuthenticated) return <div className="min-h-screen bg-soil-50 flex items-center justify-center"><p className="text-soil-400 font-body">Ladowanie...</p></div>;

  return (
    <div className="min-h-screen bg-soil-50 flex flex-col items-center px-4 py-8">
      <div className="w-full max-w-lg flex flex-col items-center gap-8 animate-fade-in-up">
        <Logo size="sm" showTagline={false} />
        <OnboardingStepper currentStep={2} steps={steps} />
        <div className="text-center"><h1 className="font-display text-3xl text-soil-900">Dodaj pola</h1><p className="text-soil-500 text-sm mt-2 font-body">Mozesz dodac wiecej pol pozniej</p></div>
        <div className="w-full max-w-sm flex flex-col gap-4">
          {fields.map((field, i) => (
            <div key={i} className="bg-white rounded-card shadow-card p-4 animate-fade-in-up" style={{ animationDelay: `${i * 80}ms` }}>
              <div className="flex items-center justify-between mb-3">
                <span className="text-sm font-medium text-soil-600 font-body">Pole {i + 1}</span>
                {fields.length > 1 && <button onClick={() => removeField(i)} className="text-soil-400 hover:text-red-500 text-sm font-body transition-colors">Usun</button>}
              </div>
              <div className="flex flex-col gap-3">
                <input type="text" value={field.name} onChange={(e) => updateField(i, 'name', e.target.value)} placeholder="Nazwa pola"
                  className="w-full min-h-[44px] px-3 py-2 rounded-input border border-soil-300 bg-white text-soil-900 placeholder:text-soil-400 focus:outline-none focus:ring-2 focus:ring-field-600 focus:border-transparent text-sm font-body" />
                <div className="flex gap-3">
                  <select value={field.crop} onChange={(e) => updateField(i, 'crop', e.target.value)}
                    className="flex-1 min-h-[44px] px-3 py-2 rounded-input border border-soil-300 bg-white text-soil-900 text-sm font-body focus:outline-none focus:ring-2 focus:ring-field-600">
                    {cropOptions.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                  <div className="flex items-center gap-1.5">
                    <input type="number" value={field.area} onChange={(e) => updateField(i, 'area', e.target.value)} placeholder="ha" min="0"
                      className="w-20 min-h-[44px] px-3 py-2 rounded-input border border-soil-300 bg-white text-soil-900 placeholder:text-soil-400 text-sm font-mono text-center focus:outline-none focus:ring-2 focus:ring-field-600" />
                    <span className="text-xs text-soil-400 font-body">ha</span>
                  </div>
                </div>
              </div>
            </div>
          ))}
          <button onClick={addField} className="w-full min-h-[44px] border-2 border-dashed border-soil-300 text-soil-500 hover:border-field-600 hover:text-field-700 rounded-card font-body text-sm font-medium transition-colors">+ Dodaj kolejne pole</button>
          <button onClick={() => router.push('/onboarding/plan-selection')} className="w-full min-h-[48px] bg-field-700 hover:bg-field-800 active:bg-field-900 text-white font-semibold rounded-button transition-colors font-body mt-2">Dalej</button>
          <button onClick={() => router.push('/onboarding/plan-selection')} className="text-soil-400 hover:text-soil-500 text-sm font-body underline underline-offset-2 text-center">Pomin - dodam pozniej</button>
        </div>
      </div>
    </div>
  );
}
