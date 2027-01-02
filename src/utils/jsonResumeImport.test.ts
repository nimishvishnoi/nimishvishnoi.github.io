import { describe, expect, it } from 'vitest';
import { toJsonResume, type PublicCareerContent } from './jsonResume';
import { MAX_JSON_RESUME_BYTES, parseJsonResume } from './jsonResumeImport';

const sample = {
  basics: {
    name: 'Synthetic Engineer',
    label: 'Full-stack engineer',
    summary: 'Synthetic career summary',
    email: 'private@example.invalid',
    phone: 'private-number',
    location: { address: 'private-address' },
    custom: { password: 'secret-credential' },
    profiles: [
      { network: 'github', url: 'https://github.com/example?token=secret#private' },
      { network: 'LinkedIn', url: 'https://www.linkedin.com/in/example/' },
      { network: 'GitHub', url: 'https://github.com.evil.invalid/example' },
      { network: 'LinkedIn', url: 'https://user:secret@linkedin.com/in/example' },
      { network: 'GitHub', url: 'javascript:alert(1)' },
      { network: 'Instagram', url: 'https://instagram.com/private' },
    ],
  },
  work: [
    { name: 'Example Company', position: 'Engineer', startDate: '2024-02', id: 'private-doc-id' },
  ],
  education: [{ institution: 'Example University', studyType: 'MBA', summary: 'In progress' }],
  skills: [{ name: 'React', level: 'advanced', keywords: ['Frontend'] }],
  projects: [
    {
      name: 'Example project',
      summary: 'Example description',
      startDate: '2024',
      url: 'https://private.invalid/credential',
    },
  ],
  references: [{ name: 'Private reference', reference: 'Private statement' }],
  adminMetadata: 'secret-admin-token',
};

describe('Local JSON Resume candidate adapter v1', () => {
  it('projects only supported fields, preserves unknown dates and strips unapproved URL data', () => {
    const result = parseJsonResume(JSON.stringify(sample));
    expect(result.ok).toBe(true);
    if (!result.ok) throw new Error('Expected candidate');
    expect(result.candidate.version).toBe(1);
    expect(result.candidate.source).toBe('json-resume');
    expect(result.candidate.basics).toEqual({
      name: 'Synthetic Engineer',
      label: 'Full-stack engineer',
      summary: 'Synthetic career summary',
      profiles: [
        { network: 'GitHub', url: 'https://github.com/example' },
        { network: 'LinkedIn', url: 'https://www.linkedin.com/in/example/' },
      ],
    });
    expect(result.omittedProfiles).toBe(4);
    expect(result.candidate.work[0]).toEqual({
      name: 'Example Company',
      position: 'Engineer',
      startDate: '2024-02',
    });
    expect(result.candidate.education[0]).toEqual({
      institution: 'Example University',
      studyType: 'MBA',
      summary: 'In progress',
    });
    expect(result.candidate.projects[0]).toEqual({
      name: 'Example project',
      summary: 'Example description',
      startDate: '2024',
    });
    expect(JSON.stringify(result)).not.toMatch(
      /private|secret|password|credential|javascript:|evil\.invalid|adminMetadata/i
    );
  });

  it('round-trips the existing portable export into the review subset without inventing properties', () => {
    const source = {
      summary: { name: 'Synthetic Engineer', title: 'Engineer', bio: 'Example summary' },
      experiences: [
        {
          id: 'private-id',
          title: 'Engineer',
          company: 'Example',
          location: 'City',
          startDate: new Date('2024-01-01T00:00:00Z'),
          endDate: null,
          description: ['Example'],
          technologies: ['C#'],
        },
      ],
      education: [
        {
          id: 'private-education',
          degree: 'MBA',
          institution: 'University',
          location: 'Online',
          field: 'Business',
          startDate: null,
          endDate: null,
          periodLabel: 'In progress',
        },
      ],
      skills: [
        {
          id: 'private-skill',
          name: 'React',
          category: 'frontend',
          proficiency: 'advanced',
        },
      ],
      skillCategories: { frontend: 'Frontend' },
      projects: [],
      socialLinks: [],
    } satisfies PublicCareerContent;
    const exported = JSON.parse(JSON.stringify(toJsonResume(source)));
    const result = parseJsonResume(JSON.stringify(exported));
    expect(result.ok).toBe(true);
    if (!result.ok) throw new Error('Expected candidate');
    expect(result.candidate.work).toEqual(exported.work);
    expect(result.candidate.education).toEqual(exported.education);
    expect(result.candidate.skills).toEqual(exported.skills);
  });

  it.each(['2024', '2024-02', '2024-02-29', '2000-02-29'])(
    'accepts valid date precision %s',
    (startDate) => {
      const result = parseJsonResume(
        JSON.stringify({ basics: { name: 'Example' }, work: [{ name: 'Company', startDate }] })
      );
      expect(result.ok && result.candidate.work[0].startDate).toBe(startDate);
    }
  );

  it.each([
    '2023-02-29',
    '1900-02-29',
    '2024-04-31',
    '2024-13',
    '2024-1',
    '2024-01-00',
    'not-a-date',
  ])('rejects invalid date %s', (startDate) => {
    expect(
      parseJsonResume(
        JSON.stringify({ basics: { name: 'Example' }, work: [{ name: 'Company', startDate }] })
      )
    ).toEqual({ ok: false, reason: 'schema' });
  });

  it('rejects invalid types, missing name, oversized fields and resource limits without raw errors', () => {
    expect(parseJsonResume('{private-secret')).toEqual({ ok: false, reason: 'json' });
    for (const raw of [
      null,
      [],
      { basics: { name: '' } },
      { basics: { name: 'Example' }, work: 'secret' },
      { basics: { name: 'x'.repeat(121) } },
      {
        basics: { name: 'Example' },
        skills: Array.from({ length: 101 }, () => ({ name: 'Skill' })),
      },
      { basics: { name: 'Example\u0000' } },
    ])
      expect(parseJsonResume(JSON.stringify(raw))).toEqual({ ok: false, reason: 'schema' });
    expect(parseJsonResume('x'.repeat(MAX_JSON_RESUME_BYTES + 1))).toEqual({
      ok: false,
      reason: 'size',
    });
    expect(parseJsonResume('é'.repeat(MAX_JSON_RESUME_BYTES / 2 + 1))).toEqual({
      ok: false,
      reason: 'size',
    });
  });

  it('omits arbitrary object keys without prototype pollution', () => {
    const result = parseJsonResume(
      '{"__proto__":{"polluted":true},"basics":{"name":"Example","constructor":{"prototype":{"polluted":true}}},"work":[{"name":"Company","__proto__":{"polluted":true}}]}'
    );
    expect(result.ok).toBe(true);
    expect(JSON.stringify(result)).not.toMatch(/__proto__|constructor|polluted/);
    expect(Object.prototype).not.toHaveProperty('polluted');
  });
});
