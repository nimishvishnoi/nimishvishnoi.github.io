import type { Education } from '@types';
import { formatDate } from '@/utils';

export function parseEducationDate(value: unknown): Date | null {
  if (!(value instanceof Date) && typeof value !== 'number' && typeof value !== 'string') {
    return null;
  }
  if (typeof value === 'string' && !value.trim()) return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function compareEducation(a: Education, b: Education): number {
  const ongoing = (item: Education) => item.periodLabel?.trim().toLowerCase() === 'in progress';
  if (ongoing(a) !== ongoing(b)) return ongoing(a) ? -1 : 1;
  return (
    (b.startDate?.getTime() ?? Number.MIN_SAFE_INTEGER) -
    (a.startDate?.getTime() ?? Number.MIN_SAFE_INTEGER)
  );
}

export function formatEducationPeriod(item: Education): string {
  if (item.periodLabel?.trim()) return item.periodLabel;
  if (item.startDate && item.endDate)
    return `${formatDate(item.startDate)} - ${formatDate(item.endDate)}`;
  if (item.startDate) return formatDate(item.startDate);
  if (item.endDate) return formatDate(item.endDate);
  return 'Dates not specified';
}
