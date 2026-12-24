import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useDarkMode } from './useDarkMode';

describe('useDarkMode', () => {
  let changeListener: ((event: MediaQueryListEvent) => void) | null = null;
  let matchesDark = false;

  beforeEach(() => {
    localStorage.clear();
    document.documentElement.classList.remove('dark');
    changeListener = null;
    matchesDark = false;

    vi.stubGlobal(
      'matchMedia',
      vi.fn(() => ({
        get matches() {
          return matchesDark;
        },
        addEventListener: (_event: string, listener: (e: MediaQueryListEvent) => void) => {
          changeListener = listener;
        },
        removeEventListener: vi.fn(),
      }))
    );
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('does not persist to localStorage until user toggles, and tracks OS preference', () => {
    const { result } = renderHook(() => useDarkMode());
    expect(result.current.darkMode).toBe(false);
    expect(localStorage.getItem('darkMode')).toBeNull();

    act(() => {
      changeListener?.({ matches: true } as MediaQueryListEvent);
    });

    expect(result.current.darkMode).toBe(true);
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(localStorage.getItem('darkMode')).toBeNull();
  });

  it('persists explicit preference when toggled', () => {
    const { result } = renderHook(() => useDarkMode());

    act(() => {
      result.current.toggleDarkMode();
    });

    expect(result.current.darkMode).toBe(true);
    expect(localStorage.getItem('darkMode')).toBe('true');
  });
});
