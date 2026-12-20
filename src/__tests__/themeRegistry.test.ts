import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('konva', () => ({ default: {} }));

import { ThemeRegistry, validateThemeDefinition } from '../engine/themeRegistry';
import { registerBuiltInThemes } from '../themes/builtInThemes';
import { editorialWarmTheme } from '../themes/editorialWarmTheme';

describe('ThemeRegistry & Built-in Theme', () => {
  beforeEach(() => {
    ThemeRegistry.clear();
  });

  it('registers and retrieves the built-in editorialWarmTheme', () => {
    registerBuiltInThemes();
    const theme = ThemeRegistry.get('editorial-warm-01');
    expect(theme).toBeDefined();
    expect(theme?.name).toBe('Sky Mist Editorial (3-Grid)');
    expect(theme?.engine).toBe('2d');
    expect(theme?.slots.length).toBeGreaterThanOrEqual(1);
    expect(theme?.fields.length).toBeGreaterThanOrEqual(1);
  });

  it('rejects invalid theme definitions missing required properties', () => {
    const result = validateThemeDefinition({
      id: '',
      name: 'Broken Theme',
      engine: 'invalid',
    });
    expect(result.valid).toBe(false);
    expect(result.errors.length).toBeGreaterThanOrEqual(3);
  });

  it('throws when registering a theme without renderBanner', () => {
    expect(() =>
      ThemeRegistry.register({
        ...editorialWarmTheme,
        id: 'missing-render',
        // @ts-expect-error testing runtime validation
        renderBanner: undefined,
      })
    ).toThrow(/Registrasi tema gagal/);
  });
});
