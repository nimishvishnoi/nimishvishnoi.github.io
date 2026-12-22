import { beforeEach, describe, expect, it, vi } from 'vitest';
import { resumePayload } from '@data/resume';

const loadContentMock = vi.hoisted(() => vi.fn());
vi.mock('@hooks/useContent', () => ({ loadPortfolioContent: loadContentMock }));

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

import { generateResumePdf } from './pdf';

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

describe('downloadGeneratedResume', () => {
  it('exports the MBA from live content instead of the bundled education', async () => {
    loadContentMock.mockResolvedValue({
      ...resumePayload,
      education: [
        {
          id: 'live-mba',
          degree: 'Master of Business Administration (MBA)',
          institution: 'Manipal University Jaipur',
          field: 'Business Administration',
          location: 'Online',
          periodLabel: 'In progress',
        },
      ],
    });
    const { downloadGeneratedResume } = await import('./resume');
    pdfMock.text.mockClear();
    pdfMock.save.mockClear();

    await expect(downloadGeneratedResume()).resolves.toBe('generated');
    expect(pdfMock.text.mock.calls.map(([text]) => text)).toContain(
      'Master of Business Administration (MBA)'
    );
    expect(pdfMock.save).toHaveBeenCalledWith('Nimish_Vishnoi_Resume.pdf');
  });
});
