'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { Logo } from '@/components/auth/logo';

type UserRole = 'rolnik' | 'doradca' | 'firma' | 'partner';

const roles: { id: UserRole; icon: string; title: string; description: string }[] = [
  { id: 'rolnik', icon: '\uD83C\uDF3E', title: 'Rolnik', description: 'Zarzadzam gospodarstwem rolnym i chce optymalizowac uprawy' },
  { id: 'doradca', icon: '\uD83D\uDCCA', title: 'Doradca / Agronom', description: 'Doradzam rolnikom i potrzebuje narzedzi analitycznych' },
  { id: 'firma', icon: '\uD83C\uDFE2', title: 'Firma', description: 'Prowadze firme rolnicza i szukam platformy do zarzadzania' },
  { id: 'partner', icon: '\uD83E\uDD1D', title: 'Partner', description: 'Chce oferowac uslugi na platformie Meteotrack' },
];

export default function KimJestesPage() {
  const router = useRouter();
  const { isAuthenticated, isLoading } = useAuth();
  const [selectedRole, setSelectedRole] = useState<UserRole | null>(null);

  useEffect(() => { if (!isLoading && !isAuthenticated) router.replace('/login'); }, [isLoading, isAuthenticated, router]);

  const handleContinue = () => {
    if (!selectedRole) return;
    if (selectedRole === 'firma' || selectedRole === 'partner') router.push(`/register/company?role=${selectedRole}`);
    else router.push(`/register/verify-phone?role=${selectedRole}`);
  };

  if (isLoading || !isAuthenticated) return <div className="min-h-screen bg-soil-50 flex items-center justify-center"><p className="text-soil-400 font-body">Ladowanie...</p></div>;

  return (
    <div className="min-h-screen bg-soil-50 flex flex-col items-center justify-center px-4 py-8">
      <div className="w-full max-w-lg flex flex-col items-center gap-8 animate-fade-in-up">
        <Logo size="sm" showTagline={false} />
        <div className="text-center">
          <h1 className="font-display text-3xl text-soil-900">Kim jestes?</h1>
          <p className="text-soil-500 text-sm mt-2 font-body">Wybierz swoja role, zeby dopasowac Meteotrack do Twoich potrzeb</p>
        </div>
        <div className="w-full grid grid-cols-1 sm:grid-cols-2 gap-4">
          {roles.map((role, i) => {
            const sel = selectedRole === role.id;
            return (
              <button key={role.id} onClick={() => setSelectedRole(role.id)}
                className={`flex flex-col items-center gap-3 p-6 rounded-card border-2 transition-all text-center animate-fade-in-up ${sel ? 'border-field-600 bg-field-50 shadow-card' : 'border-soil-200 bg-white hover:border-soil-300 hover:shadow-card'}`}
                style={{ animationDelay: `${i * 80}ms` }}>
                <span className="text-4xl">{role.icon}</span>
                <h3 className={`font-semibold text-lg font-body ${sel ? 'text-field-800' : 'text-soil-800'}`}>{role.title}</h3>
                <p className="text-soil-500 text-sm leading-relaxed font-body">{role.description}</p>
              </button>
            );
          })}
        </div>
        <button onClick={handleContinue} disabled={!selectedRole}
          className="w-full max-w-xs min-h-[48px] bg-field-700 hover:bg-field-800 active:bg-field-900 text-white font-semibold rounded-button transition-colors disabled:opacity-40 disabled:cursor-not-allowed font-body">Dalej</button>
      </div>
    </div>
  );
}
