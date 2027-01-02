import { beforeEach, describe, expect, it, vi } from 'vitest';
import { resumePayload } from '@data/resume';
import { skillCategories } from '@data/skills';

const pdfMock = vi.hoisted(() => ({
  text: vi.fn(),
  addPage: vi.fn(),
  save: vi.fn(),
  splitTextToSize: vi.fn((text: string) => [text]),
}));

vi.mock('jspdf/dist/jspdf.es.min.js', () => ({
  jsPDF: class {
    setFont = vi.fn();
    setFontSize = vi.fn();
    setTextColor = vi.fn();
    text = pdfMock.text;
    addPage = pdfMock.addPage;
    save = pdfMock.save;
    splitTextToSize = pdfMock.splitTextToSize;
  },
}));

vi.mock('@services/analytics', () => ({ default: { logResumeDownload: vi.fn() } }));

import { generateResumePdf } from './pdf';
import { downloadGeneratedResume } from './resume';

describe('generateResumePdf', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('includes every project and displays Nagarro once for its promotion roles', () => {
    generateResumePdf(
      resumePayload.summary,
      resumePayload.education,
      resumePayload.experiences,
      resumePayload.skills,
      resumePayload.projects,
      resumePayload.contactInfo,
      resumePayload.achievements
    );

    const renderedText = pdfMock.text.mock.calls.map(([text]) => text);
    const renderedTextBlocks = renderedText.flatMap((text) =>
      Array.isArray(text) ? text : [text]
    );

    expect(renderedTextBlocks).toContain('Projects');
    resumePayload.projects.forEach((project) => {
      expect(renderedTextBlocks).toContain(project.title);
    });
    expect(renderedTextBlocks.filter((text) => text === 'Nagarro')).toHaveLength(1);
    expect(pdfMock.save).toHaveBeenCalledWith('Nimish_Vishnoi_Resume.pdf');
  });

  it('includes the confirmed MBA on a cold or offline static resume without invented dates', () => {
    const mba = resumePayload.education.find((item) => item.degree.includes('MBA'));
    expect(mba?.startDate).toBeNull();
    expect(mba?.endDate).toBeNull();
    generateResumePdf(
      resumePayload.summary,
      resumePayload.education,
      resumePayload.experiences,
      resumePayload.skills,
      resumePayload.projects,
      resumePayload.contactInfo,
      resumePayload.achievements
    );
    const text = pdfMock.text.mock.calls
      .map(([value]) => value)
      .flat()
      .join(' ');
    expect(text).toContain('Master of Business Administration (MBA)');
    expect(text).toContain('Manipal University Jaipur');
    expect(text).toContain('Business Administration • In progress');
    expect(text).not.toContain('Invalid Date');
  });

  it('downloads the live content supplied by portfolio entry points instead of the static payload', async () => {
    const liveContent = {
      ...resumePayload,
      skillCategories,
      education: [
        {
          id: 'synthetic-live-mba',
          degree: 'Master of Business Administration (MBA)',
          institution: 'Synthetic Live University',
          field: 'Business Administration',
          location: 'Online',
          startDate: null,
          endDate: null,
          periodLabel: 'In progress',
        },
      ],
    };
    await expect(downloadGeneratedResume(liveContent)).resolves.toBe('generated');
    const text = pdfMock.text.mock.calls
      .map(([value]) => value)
      .flat()
      .join(' ');
    expect(text).toContain('Master of Business Administration (MBA)');
    expect(text).toContain('Synthetic Live University');
    expect(text).toContain('Business Administration • In progress');
    expect(text).not.toContain('Manipal University Jaipur');
    expect(pdfMock.save).toHaveBeenCalledWith('Nimish_Vishnoi_Resume.pdf');
  });

  it('starts a project on a fresh page when the full entry would run past the page', () => {
    const projects = [
      {
        id: 'long-project',
        title: 'Long project',
        year: 2025,
        category: 'web' as const,
        description: 'Detailed project summary',
        technologies: ['React'],
      },
    ];
    pdfMock.splitTextToSize.mockImplementation((text) =>
      text === 'Detailed project summary' ? Array.from({ length: 40 }, () => text) : [text]
    );

    generateResumePdf(
      { ...resumePayload.summary, bio: 'A short summary.' },
      [],
      [],
      [],
      projects,
      resumePayload.contactInfo,
      []
    );

    expect(pdfMock.addPage).toHaveBeenCalled();
    expect(pdfMock.text.mock.calls.map(([text]) => text)).toContain('Long project');
  });
});
