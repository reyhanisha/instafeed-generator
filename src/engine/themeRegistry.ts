import Konva from 'konva';
import * as THREE from 'three';
import type { ThemePlugin } from '../types/studio';

export interface ThemeValidationResult {
  valid: boolean;
  errors: string[];
}

export function validateThemeDefinition(theme: unknown): ThemeValidationResult {
  const errors: string[] = [];
  if (!theme || typeof theme !== 'object') {
    return { valid: false, errors: ['Objek tema harus berupa plain object.'] };
  }

  const candidate = theme as Partial<ThemePlugin>;
  if (!candidate.id || typeof candidate.id !== 'string' || !candidate.id.trim()) {
    errors.push('Properti wajib "id" (string non-kosong) tidak ditemukan.');
  }
  if (!candidate.name || typeof candidate.name !== 'string' || !candidate.name.trim()) {
    errors.push('Properti wajib "name" (string non-kosong) tidak ditemukan.');
  }
  if (candidate.engine !== '2d' && candidate.engine !== '3d') {
    errors.push('Properti "engine" harus bernilai "2d" atau "3d".');
  }
  if (!Array.isArray(candidate.slots)) {
    errors.push('Properti wajib "slots" harus berupa array.');
  }
  if (!Array.isArray(candidate.fields)) {
    errors.push('Properti wajib "fields" harus berupa array.');
  }
  if (typeof candidate.renderBanner !== 'function') {
    errors.push('Properti wajib "renderBanner" harus berupa function.');
  }

  return { valid: errors.length === 0, errors };
}

class ThemeRegistryImpl {
  private registry = new Map<string, ThemePlugin>();

  register(theme: ThemePlugin): ThemePlugin {
    const validation = validateThemeDefinition(theme);
    if (!validation.valid) {
      throw new Error(`Registrasi tema gagal: ${validation.errors.join(' ')}`);
    }

    const normalized: ThemePlugin = {
      ...theme,
      defaultTopColor: theme.defaultTopColor || '#F5F0E6',
      defaultBottomColor: theme.defaultBottomColor || '#E5DDD0',
    };

    this.registry.set(normalized.id, normalized);
    return normalized;
  }

  get(id: string): ThemePlugin | undefined {
    return this.registry.get(id);
  }

  getAll(): ThemePlugin[] {
    return Array.from(this.registry.values());
  }

  unregister(id: string): boolean {
    return this.registry.delete(id);
  }

  clear(): void {
    this.registry.clear();
  }
}

export const ThemeRegistry = new ThemeRegistryImpl();

declare global {
  interface Window {
    ThemeRegistry: ThemeRegistryImpl;
    Konva: typeof Konva;
    THREE: typeof THREE;
  }
}

if (typeof window !== 'undefined') {
  window.Konva = Konva;
  window.THREE = THREE;
  window.ThemeRegistry = ThemeRegistry;
}
