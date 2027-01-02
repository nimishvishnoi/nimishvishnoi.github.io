import { z } from 'zod';
import { normalizeProfessionalProfile } from './professionalProfiles';

export const MAX_JSON_RESUME_BYTES = 256 * 1024;
const MAX_ENTRIES = 100;
const MAX_LIST_ITEMS = 40;

function hasOnlyTextCharacters(value: string): boolean {
  for (const character of value) {
    const code = character.codePointAt(0) ?? 0;
    if ((code < 32 && ![9, 10, 13].includes(code)) || code === 127) return false;
  }
  return true;
}

const text = (max: number) => z.string().max(max).trim().min(1).refine(hasOnlyTextCharacters);
const field = (max: number) => text(max).optional();
const keywords = z.array(text(120)).max(MAX_LIST_ITEMS).optional();
const highlights = z.array(text(1500)).max(MAX_LIST_ITEMS).optional();

// Preserve the precision supplied by the author (year, month or calendar day).
// Unknown dates are omitted; never manufacture a January 1 date.
function validPartialDate(value: string): boolean {
  const parts = /^(1\d{3}|2\d{3})(?:-(0[1-9]|1[0-2])(?:-(0[1-9]|[12]\d|3[01]))?)?$/.exec(value);
  if (!parts) return false;
  if (!parts[3]) return true;
  const year = Number(parts[1]);
  const month = Number(parts[2]);
  const day = Number(parts[3]);
  const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
  return day <= [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][month - 1];
}
const date = z.string().refine(validPartialDate).optional();

// z.object reconstructs only known keys. Do not passthrough/import unknown keys.
// This is the portfolio's deliberately narrow candidate subset, not a validator
// for every JSON Resume 1.x field.
const profileSchema = z.object({ network: text(80), url: text(2048) });
const candidateSchema = z.object({
  basics: z.object({
    name: text(120),
    label: field(200),
    summary: field(4000),
    profiles: z.array(profileSchema).max(20).optional(),
  }),
  work: z
    .array(
      z.object({
        name: text(200),
        position: field(200),
        location: field(200),
        startDate: date,
        endDate: date,
        summary: field(3000),
        highlights,
        keywords,
      })
    )
    .max(MAX_ENTRIES)
    .optional(),
  education: z
    .array(
      z.object({
        institution: text(200),
        area: field(200),
        studyType: field(200),
        location: field(200),
        startDate: date,
        endDate: date,
        summary: field(3000),
      })
    )
    .max(MAX_ENTRIES)
    .optional(),
  skills: z
    .array(
      z.object({
        name: text(160),
        level: field(120),
        keywords,
      })
    )
    .max(MAX_ENTRIES)
    .optional(),
  projects: z
    .array(
      z.object({
        name: text(200),
        summary: field(3000),
        highlights,
        keywords,
        startDate: date,
        endDate: date,
      })
    )
    .max(MAX_ENTRIES)
    .optional(),
});

type ParsedCandidate = z.infer<typeof candidateSchema>;
export type ResumeImportCandidateV1 = {
  version: 1;
  source: 'json-resume';
  basics: Omit<ParsedCandidate['basics'], 'profiles'> & {
    profiles: NonNullable<ReturnType<typeof normalizeProfessionalProfile>>[];
  };
  work: NonNullable<ParsedCandidate['work']>;
  education: NonNullable<ParsedCandidate['education']>;
  skills: NonNullable<ParsedCandidate['skills']>;
  projects: NonNullable<ParsedCandidate['projects']>;
};

export type ResumeImportResult =
  | { ok: true; candidate: ResumeImportCandidateV1; omittedProfiles: number }
  | { ok: false; reason: 'size' | 'json' | 'schema' };

// Pure local boundary. Neither the raw source nor validator diagnostics are
// returned; callers must never send the input or candidate to logs or services.
export function parseJsonResume(input: string): ResumeImportResult {
  if (input.length > MAX_JSON_RESUME_BYTES || new Blob([input]).size > MAX_JSON_RESUME_BYTES) {
    return { ok: false, reason: 'size' };
  }
  let raw: unknown;
  try {
    raw = JSON.parse(input.replace(/^\uFEFF/u, ''));
  } catch {
    return { ok: false, reason: 'json' };
  }
  const parsed = candidateSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, reason: 'schema' };

  const { basics, work, education, skills, projects } = parsed.data;
  const { profiles, ...publicBasics } = basics;
  const recognizedProfiles = (profiles ?? []).flatMap(({ network, url }) => {
    const platform =
      network.toLowerCase() === 'github'
        ? 'GitHub'
        : network.toLowerCase() === 'linkedin'
          ? 'LinkedIn'
          : network;
    const profile = normalizeProfessionalProfile(platform, url);
    return profile ? [profile] : [];
  });
  return {
    ok: true,
    candidate: {
      version: 1,
      source: 'json-resume',
      basics: { ...publicBasics, profiles: recognizedProfiles },
      work: work ?? [],
      education: education ?? [],
      skills: skills ?? [],
      projects: projects ?? [],
    },
    omittedProfiles: (profiles?.length ?? 0) - recognizedProfiles.length,
  };
}
