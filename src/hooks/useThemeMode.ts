import { Capacitor } from '@capacitor/core';
import { useEffect, useState } from 'react';

export type ThemeMode = 'dark' | 'light';

const STORAGE_KEY = 'ig-memory-studio-theme-mode';

interface SystemBarsPlugin {
  setStyle?: (options: { style: 'DARK' | 'LIGHT' | 'DEFAULT' }) => Promise<void>;
}

export function useThemeMode() {
  const [mode, setMode] = useState<ThemeMode>(() => {
    if (typeof window === 'undefined') return 'dark';
    const saved = window.localStorage.getItem(STORAGE_KEY);
    return saved === 'light' || saved === 'dark' ? saved : 'dark';
  });

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', mode === 'dark');
    window.localStorage.setItem(STORAGE_KEY, mode);

    if (Capacitor.isNativePlatform()) {
      const systemBars = (Capacitor as unknown as { Plugins?: { SystemBars?: SystemBarsPlugin } })
        .Plugins?.SystemBars;
      void systemBars?.setStyle?.({ style: mode === 'dark' ? 'DARK' : 'LIGHT' });
    }
  }, [mode]);

  const toggleMode = () => {
    setMode((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  return { mode, setMode, toggleMode };
}
