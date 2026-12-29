/**
 * Education data
 */
import type { Education, ResumeSummary } from '@types';
import siteContent from './site-content.json';

import { parseEducationDate } from '@/utils/educationDates';

export const education = (
  ((siteContent as Record<string, unknown>).education as Record<string, unknown>[]) ?? []
).map((e: Record<string, unknown>) => ({
  ...e,
  startDate: parseEducationDate(e.startDate),
  endDate: parseEducationDate(e.endDate),
})) as Education[];

export const summary = (siteContent as Record<string, unknown>).summary as ResumeSummary;
