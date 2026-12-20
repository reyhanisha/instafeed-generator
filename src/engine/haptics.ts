import { Capacitor } from '@capacitor/core';
import { Haptics, ImpactStyle } from '@capacitor/haptics';

export function triggerHaptic(kind: 'light' | 'medium' | 'selection' = 'light'): void {
  if (!Capacitor.isNativePlatform()) return;
  try {
    if (kind === 'selection') {
      void Haptics.selectionChanged().catch(() => {});
    } else if (kind === 'medium') {
      void Haptics.impact({ style: ImpactStyle.Medium }).catch(() => {});
    } else {
      void Haptics.impact({ style: ImpactStyle.Light }).catch(() => {});
    }
  } catch {
    // Ignore unsupported haptic hardware
  }
}
