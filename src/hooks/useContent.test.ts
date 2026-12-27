import { renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useContent } from './useContent';

const config = vi.hoisted(() => ({ configured: true }));
vi.mock('../services/firebaseConfig', () => ({
  isFirebaseConfigured: () => config.configured,
}));

describe('MBA education fallback', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    sessionStorage.clear();
  });
  afterEach(() => {
    vi.useRealTimers();
  });
  it.each([true, false])(
    'includes MBA before remote data is fetched (configured=%s)',
    (configured) => {
      config.configured = configured;
      const { result, unmount } = renderHook(() => useContent());
      const education = result.current.content.education;
      expect(education[0]).toMatchObject({
        degree: 'Master of Business Administration (MBA)',
        institution: 'Manipal University Jaipur',
        periodLabel: 'In progress',
        startDate: null,
        endDate: null,
      });
      expect(result.current.isLoading).toBe(configured);
      unmount();
    }
  );
});
