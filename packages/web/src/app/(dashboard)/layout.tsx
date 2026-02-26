'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';
import { MockDataProvider } from '@/lib/mock-data-context';
import { DashboardLayout } from '@/components/layout/dashboard-layout';

export default function AuthenticatedLayout({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth();
  const router = useRouter();
  useEffect(() => { if (!isLoading && !isAuthenticated) router.replace('/login'); }, [isLoading, isAuthenticated, router]);
  if (isLoading) return <div className="min-h-screen bg-soil-50 flex items-center justify-center"><div className="flex flex-col items-center gap-3"><div className="w-8 h-8 border-2 border-field-700 border-t-transparent rounded-full animate-spin" /><p className="text-soil-400 font-body text-sm">Ladowanie...</p></div></div>;
  if (!isAuthenticated) return null;
  return <MockDataProvider><DashboardLayout>{children}</DashboardLayout></MockDataProvider>;
}
