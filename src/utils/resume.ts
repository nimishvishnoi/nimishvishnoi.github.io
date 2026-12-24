import { resumeFileUrl } from '@/constants/site';
import { resumePayload } from '@data/resume';
import analytics from '@services/analytics';
import type { PortfolioContent } from '@hooks/useContent';

export const downloadPredefinedResume = (): void => {
  const link = document.createElement('a');
  link.href = resumeFileUrl;
  link.download = 'Nimish_Resume.pdf';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};

export const downloadGeneratedResume = async (
  content?: Pick<
    PortfolioContent,
    | 'summary'
    | 'education'
    | 'experiences'
    | 'skills'
    | 'projects'
    | 'contactInfo'
    | 'achievements'
    | 'skillCategories'
  >
): Promise<'generated' | 'fallback'> => {
  const source = content ?? resumePayload;
  try {
    const { generateResumePdf } = await import('@/utils/pdf');

    generateResumePdf(
      source.summary,
      source.education,
      source.experiences,
      source.skills,
      source.projects,
      source.contactInfo,
      source.achievements,
      content?.skillCategories
    );
    void analytics.logResumeDownload('pdf', 'generated');
    return 'generated';
  } catch (error) {
    console.error('Resume generation failed. Falling back to the predefined PDF.', error);
    downloadPredefinedResume();
    void analytics.logResumeDownload('pdf', 'static-fallback');
    return 'fallback';
  }
};
