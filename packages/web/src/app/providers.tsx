'use client';

import type { ReactNode } from 'react';
import { AuthProvider } from '@/lib/auth-context';
import { ViewProvider } from '@/lib/view-context';
import { ImpersonationProvider } from '@/lib/impersonation-context';
import { GluestackUIProvider } from '@/components/ui/gluestack-ui-provider';

export function Providers({ children }: { children: ReactNode }) {
  return (
    <GluestackUIProvider mode="light">
      <AuthProvider>
        <ViewProvider>
          <ImpersonationProvider>{children}</ImpersonationProvider>
        </ViewProvider>
      </AuthProvider>
    </GluestackUIProvider>
  );
}
