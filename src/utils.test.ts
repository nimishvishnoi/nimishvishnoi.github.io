import { describe, expect, it } from 'vitest';
import {
  calculateExperience,
  formatDate,
  formatDateRange,
  formatExperience,
  getTotalExperience,
} from './utils';

describe('experience and date utilities', () => {
  it('calculates years and months between two dates', () => {
    expect(calculateExperience(new Date('2020-01-15'), new Date('2023-04-20'))).toEqual({
      years: 3,
      months: 3,
    });
  });

  it('adjusts months when end day precedes start day', () => {
    expect(calculateExperience(new Date('2020-03-25'), new Date('2022-03-10'))).toEqual({
      years: 1,
      months: 11,
    });
  });

  it('returns zeroes when end date precedes start date', () => {
    expect(calculateExperience(new Date('2025-01-01'), new Date('2024-01-01'))).toEqual({
      years: 0,
      months: 0,
    });
  });

  it('formats singular, plural, and sub-month durations', () => {
    expect(formatExperience(1, 1)).toBe('1 Year 1 Month');
    expect(formatExperience(5, 2)).toBe('5 Years 2 Months');
    expect(formatExperience(2, 0)).toBe('2 Years');
    expect(formatExperience(0, 3)).toBe('3 Months');
    expect(formatExperience(0, 0)).toBe('Less than 1 Month');
  });

  it('formats dates and ranges with Present fallback', () => {
    expect(formatDate(null)).toBe('Present');
    expect(formatDateRange(new Date('2024-01-15'), null)).toMatch(/Jan 2024 - Present/);
  });

  it('returns zeroes when experience list is empty', () => {
    expect(getTotalExperience([])).toEqual({ years: 0, months: 0 });
  });
});
