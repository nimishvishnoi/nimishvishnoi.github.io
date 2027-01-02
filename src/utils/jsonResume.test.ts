import { describe, expect, it, vi } from 'vitest';
import { downloadJsonResume, toJsonResume, type PublicCareerContent } from './jsonResume';

const sample = {
  summary: { name: 'Example', title: 'Engineer', bio: 'Public summary' },
  experiences: [
    {
      id: 'private-doc-id',
      company: 'Company',
      title: 'Engineer',
      location: 'City',
      startDate: new Date('2025-01-01T00:00:00Z'),
      endDate: null,
      description: ['Public result'],
      technologies: ['C#'],
    },
  ],
  education: [
    {
      id: 'education-document-id',
      degree: 'MBA',
      institution: 'University',
      field: 'Management',
      location: 'Online',
      startDate: null,
      endDate: null,
      periodLabel: 'In progress',
    },
  ],
  skills: [{ id: 'skill-1', name: 'React', category: 'frontend', proficiency: 'advanced' }],
  skillCategories: { frontend: 'Frontend' },
  projects: [
    {
      id: 'project-doc-id',
      title: 'Project',
      year: 2025,
      description: 'Public project',
      technologies: ['React'],
      category: 'web',
      url: 'https://private.example/token',
    },
  ],
  socialLinks: [
    { id: 'a', platform: 'GitHub', icon: '', url: 'https://github.com/example?token=secret' },
    { id: 'b', platform: 'LinkedIn', icon: '', url: 'https://www.linkedin.com/in/example/' },
    { id: 'c', platform: 'Instagram', icon: '', url: 'https://instagram.com/private' },
    { id: 'd', platform: 'GitHub', icon: '', url: 'https://github.com.evil.example/example' },
    { id: 'e', platform: 'LinkedIn', icon: '', url: 'https://user:secret@linkedin.com/in/example' },
  ],
  contactInfo: { email: 'private@example.com', phone: 'private-phone' },
  adminMetadata: 'secret-admin-data',
} satisfies PublicCareerContent & { contactInfo: unknown; adminMetadata: string };

describe('JSON Resume public export', () => {
  it('maps public career facts without inventing dates or exporting private fields', () => {
    const result = JSON.parse(JSON.stringify(toJsonResume(sample)));
    expect(result.basics).toEqual({
      name: 'Example',
      label: 'Engineer',
      summary: 'Public summary',
      profiles: [
        { network: 'GitHub', url: 'https://github.com/example' },
        { network: 'LinkedIn', url: 'https://www.linkedin.com/in/example/' },
      ],
    });
    expect(result.work[0]).toMatchObject({
      name: 'Company',
      position: 'Engineer',
      startDate: '2025-01-01',
    });
    expect(result.work[0]).not.toHaveProperty('endDate');
    expect(result.education[0]).toEqual({
      institution: 'University',
      area: 'Management',
      studyType: 'MBA',
      location: 'Online',
      summary: 'In progress',
    });
    expect(result.skills[0]).toEqual({ name: 'React', level: 'advanced', keywords: ['Frontend'] });
    expect(result.projects[0]).toEqual({
      name: 'Project',
      summary: 'Public project',
      keywords: ['React'],
    });
    const output = JSON.stringify(result);
    expect(output).not.toMatch(/private|secret|token|evil\.example|doc-id|document-id/);
  });

  it('downloads the generated JSON and releases the local URL without a network call', async () => {
    const createObjectURL = vi.fn((_blob: Blob) => 'blob:local-resume');
    const revokeObjectURL = vi.fn();
    vi.stubGlobal('URL', Object.assign(class extends URL {}, { createObjectURL, revokeObjectURL }));
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    vi.useFakeTimers();
    try {
      downloadJsonResume(sample);
      expect(createObjectURL).toHaveBeenCalledOnce();
      const blob = createObjectURL.mock.calls[0][0] as Blob;
      expect(blob.type).toBe('application/json');
      expect(click).toHaveBeenCalledOnce();
      expect((click.mock.instances[0] as HTMLAnchorElement).download).toBe('resume.json');
      expect(document.querySelector('a[download="resume.json"]')).toBeNull();
      vi.advanceTimersByTime(1000);
      expect(revokeObjectURL).toHaveBeenCalledWith('blob:local-resume');
    } finally {
      click.mockRestore();
      vi.unstubAllGlobals();
      vi.useRealTimers();
    }
  });

  it('omits invalid date values rather than inventing a date', () => {
    const invalid = {
      ...sample,
      experiences: [{ ...sample.experiences[0], startDate: new Date(NaN) }],
    };
    expect(JSON.parse(JSON.stringify(toJsonResume(invalid))).work[0]).not.toHaveProperty(
      'startDate'
    );
  });
});
