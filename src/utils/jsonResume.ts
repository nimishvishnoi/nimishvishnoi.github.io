// Maps only the public portfolio representation into the open JSON Resume format.
// https://jsonresume.org/spec
import type { PortfolioContent } from '@hooks/useContent';

export type PublicCareerContent = Pick<
  PortfolioContent,
  | 'summary'
  | 'experiences'
  | 'education'
  | 'skills'
  | 'skillCategories'
  | 'projects'
  | 'socialLinks'
>;

function dateOnly(value: Date | null): string | undefined {
  return value instanceof Date && Number.isFinite(value.getTime())
    ? value.toISOString().slice(0, 10)
    : undefined;
}

// Export only regular, public professional profile URLs. Reject credentials,
// non-HTTPS links, unexpected hosts and paths; discard any tracking parameters.
function professionalProfiles(links: PublicCareerContent['socialLinks']) {
  return links.flatMap(({ platform, url }) => {
    try {
      const endpoint = new URL(url);
      if (
        endpoint.protocol !== 'https:' ||
        endpoint.username ||
        endpoint.password ||
        endpoint.port
      ) {
        return [];
      }
      const github = endpoint.hostname === 'github.com' && /^\/[\w-]+\/?$/.test(endpoint.pathname);
      const linkedIn =
        ['linkedin.com', 'www.linkedin.com'].includes(endpoint.hostname) &&
        /^\/in\/[\w-]+\/?$/.test(endpoint.pathname);
      if (platform === 'GitHub' && github) {
        return [{ network: platform, url: endpoint.origin + endpoint.pathname }];
      }
      if (platform === 'LinkedIn' && linkedIn) {
        return [{ network: platform, url: endpoint.origin + endpoint.pathname }];
      }
    } catch {
      // Malformed links are not required to export the rest of the profile.
    }
    return [];
  });
}

export function toJsonResume(content: PublicCareerContent) {
  return {
    basics: {
      name: content.summary.name,
      label: content.summary.title,
      summary: content.summary.bio,
      profiles: professionalProfiles(content.socialLinks),
    },
    work: content.experiences.map((item) => ({
      name: item.company,
      position: item.title,
      location: item.location,
      startDate: dateOnly(item.startDate),
      endDate: dateOnly(item.endDate),
      highlights: [...item.description],
      keywords: [...item.technologies],
    })),
    education: content.education.map((item) => ({
      institution: item.institution,
      area: item.field,
      studyType: item.degree,
      location: item.location,
      startDate: dateOnly(item.startDate),
      endDate: dateOnly(item.endDate),
      summary: item.periodLabel,
    })),
    skills: content.skills.map((item) => ({
      name: item.name,
      level: item.proficiency,
      keywords: [content.skillCategories[item.category] ?? item.category],
    })),
    projects: content.projects.map((item) => ({
      name: item.title,
      summary: item.description,
      keywords: [...item.technologies],
    })),
  };
}

export function downloadJsonResume(content: PublicCareerContent): void {
  const blob = new Blob([JSON.stringify(toJsonResume(content), null, 2) + '\n'], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = 'resume.json';
  try {
    document.body.appendChild(anchor);
    anchor.click();
  } finally {
    anchor.remove();
    // Give the browser time to begin the download before revoking the object URL.
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}
