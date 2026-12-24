/**
 * Dark Mode Hook
 */
import { useState, useEffect } from 'react';

const STORAGE_KEY = 'darkMode';

const readStoredPreference = (): boolean | null => {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === 'true') return true;
    if (saved === 'false') return false;
    return null;
  } catch {
    return null;
  }
};

const getSystemPreference = (): boolean => {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches;
};

export const useDarkMode = (): {
  darkMode: boolean;
  toggleDarkMode: () => void;
} => {
  const [hasExplicitPreference, setHasExplicitPreference] = useState<boolean>(
    () => typeof window !== 'undefined' && readStoredPreference() !== null
  );
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    if (typeof window === 'undefined') {
      return false;
    }
    return readStoredPreference() ?? getSystemPreference();
  });

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
    document.documentElement.style.colorScheme = darkMode ? 'dark' : 'light';
  }, [darkMode]);

  useEffect(() => {
    if (hasExplicitPreference) {
      try {
        window.localStorage.setItem(STORAGE_KEY, String(darkMode));
      } catch {
        // Persisting theme is a convenience; the UI still works without storage access.
      }
      return undefined;
    }

    if (typeof window.matchMedia !== 'function') {
      return undefined;
    }

    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    const handleChange = (event: MediaQueryListEvent): void => {
      setDarkMode(event.matches);
    };

    mediaQuery.addEventListener('change', handleChange);
    return () => mediaQuery.removeEventListener('change', handleChange);
  }, [darkMode, hasExplicitPreference]);

  const toggleDarkMode = (): void => {
    setHasExplicitPreference(true);
    setDarkMode((previousValue) => !previousValue);
  };

  return { darkMode, toggleDarkMode };
};
