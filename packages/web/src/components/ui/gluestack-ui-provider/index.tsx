'use client';

import React, { useEffect, useLayoutEffect } from 'react';
import { config } from './config';

const useIsomorphicLayoutEffect =
  typeof window !== 'undefined' ? useLayoutEffect : useEffect;

type Mode = 'light' | 'dark' | 'system';

function getColorMode(): 'light' | 'dark' {
  if (typeof window === 'undefined') return 'light';
  return window.matchMedia('(prefers-color-scheme: dark)').matches
    ? 'dark'
    : 'light';
}

export function GluestackUIProvider({
  mode = 'light',
  children,
}: {
  mode?: Mode;
  children: React.ReactNode;
}) {
  const [colorMode, setColorMode] = React.useState<'light' | 'dark'>(
    mode === 'system' ? 'light' : mode
  );

  useIsomorphicLayoutEffect(() => {
    if (mode === 'system') {
      setColorMode(getColorMode());
      const mq = window.matchMedia('(prefers-color-scheme: dark)');
      const handler = (e: MediaQueryListEvent) =>
        setColorMode(e.matches ? 'dark' : 'light');
      mq.addEventListener('change', handler);
      return () => mq.removeEventListener('change', handler);
    }
    setColorMode(mode);
  }, [mode]);

  useIsomorphicLayoutEffect(() => {
    const tokens = config[colorMode];
    const root = document.documentElement;
    for (const [key, value] of Object.entries(tokens)) {
      root.style.setProperty(key, value);
    }
  }, [colorMode]);

  return <>{children}</>;
}
