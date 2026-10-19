import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  DARK_CLASS,
  THEME_STORAGE_KEY,
  applyTheme,
  isThemePreference,
  nextPreference,
  readStoredPreference,
  resolveTheme,
  storePreference,
} from './theme';

function mockSystemDark(dark: boolean): void {
  vi.stubGlobal(
    'matchMedia',
    vi.fn().mockImplementation((query: string) => ({
      matches: dark && query.includes('dark'),
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })),
  );
}

beforeEach(() => {
  window.localStorage.clear();
  document.documentElement.className = '';
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('theme preference', () => {
  it('recognises only the three known preferences', () => {
    expect(isThemePreference('light')).toBe(true);
    expect(isThemePreference('dark')).toBe(true);
    expect(isThemePreference('system')).toBe(true);
    expect(isThemePreference('sepia')).toBe(false);
    expect(isThemePreference(null)).toBe(false);
    expect(isThemePreference(7)).toBe(false);
  });

  it('cycles system -> light -> dark -> system', () => {
    expect(nextPreference('system')).toBe('light');
    expect(nextPreference('light')).toBe('dark');
    expect(nextPreference('dark')).toBe('system');
  });

  it('defaults to system when nothing is stored or storage is unavailable', () => {
    expect(readStoredPreference()).toBe('system');
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('storage disabled');
    });
    expect(readStoredPreference()).toBe('system');
  });

  it('ignores a stored value that is not a preference', () => {
    window.localStorage.setItem(THEME_STORAGE_KEY, 'chartreuse');
    expect(readStoredPreference()).toBe('system');
  });

  it('round-trips a stored preference', () => {
    storePreference('dark');
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark');
    expect(readStoredPreference()).toBe('dark');
  });

  it('resolves system against the OS setting', () => {
    mockSystemDark(true);
    expect(resolveTheme('system')).toBe('dark');
    mockSystemDark(false);
    expect(resolveTheme('system')).toBe('light');
  });

  it('resolves an explicit preference without consulting the OS', () => {
    mockSystemDark(true);
    expect(resolveTheme('light')).toBe('light');
    mockSystemDark(false);
    expect(resolveTheme('dark')).toBe('dark');
  });

  it('toggles the dark class and the browser chrome colour', () => {
    const meta = document.createElement('meta');
    meta.setAttribute('name', 'theme-color');
    document.head.append(meta);

    applyTheme('dark');
    expect(document.documentElement.classList.contains(DARK_CLASS)).toBe(true);
    expect(meta.getAttribute('content')).toBe('#04102c');

    applyTheme('light');
    expect(document.documentElement.classList.contains(DARK_CLASS)).toBe(false);
    expect(meta.getAttribute('content')).toBe('#021236');
    meta.remove();
  });
});
