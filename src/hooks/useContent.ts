/**
 * useContent — fetches portfolio content from Firestore with sessionStorage caching.
 * Returns loading state and the data, falling back to static data when offline or unconfigured.
 */
import { useState, useEffect } from 'react';
import { parseEducationDate } from '@/utils/educationDates';
import { correctLegacyAchievement } from '@/utils/achievementCorrection';
import type {
  Skill,
  Project,
  Experience,
  Education,
  Achievement,
  SocialLink,
  ContactInfo,
  ResumeSummary,
} from '../types';
import type { AboutContent } from '../services/content';
import { isFirebaseConfigured } from '../services/firebaseConfig';

export interface PortfolioContent {
  about: AboutContent;
  skills: Skill[];
  skillCategories: Record<string, string>;
  projects: Project[];
  experiences: Experience[];
  education: Education[];
  achievements: Achievement[];
  contactInfo: ContactInfo;
  socialLinks: SocialLink[];
  summary: ResumeSummary;
}

// Static fallbacks for initial render (avoids layout shift)
import { aboutContent } from '../data/about';
import { skills, skillCategories } from '../data/skills';
import { projects } from '../data/projects';
import { experiences } from '../data/experience';
import { education, summary } from '../data/education';
import { achievements } from '../data/achievements';
import { contactInfo, socialLinks } from '../data/contact';

const STATIC_DEFAULTS: PortfolioContent = {
  about: aboutContent,
  skills,
  skillCategories,
  projects,
  experiences,
  education,
  achievements,
  contactInfo,
  socialLinks,
  summary,
};

const CONTENT_CACHE_KEY = 'portfolio_content_cache_v1';
const CONTENT_CACHE_TTL_MS = 5 * 60 * 1000;

let sharedContentRequest: Promise<PortfolioContent> | null = null;
const contentListeners = new Set<(content: PortfolioContent) => void>();

interface CachedPayload {
  timestamp: number;
  content: PortfolioContent;
}

function reviveDates(content: PortfolioContent): PortfolioContent {
  return {
    ...content,
    achievements: content.achievements.map(correctLegacyAchievement),
    experiences: content.experiences.map((exp) => ({
      ...exp,
      startDate: new Date(exp.startDate),
      endDate: exp.endDate ? new Date(exp.endDate) : null,
    })),
    education: content.education.map((edu) => ({
      ...edu,
      startDate: parseEducationDate(edu.startDate),
      endDate: parseEducationDate(edu.endDate),
    })),
  };
}

function readCachedContent(): PortfolioContent | null {
  try {
    const raw = window.sessionStorage.getItem(CONTENT_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CachedPayload;
    if (!parsed || typeof parsed.timestamp !== 'number' || !parsed.content) return null;
    if (Date.now() - parsed.timestamp > CONTENT_CACHE_TTL_MS) {
      window.sessionStorage.removeItem(CONTENT_CACHE_KEY);
      return null;
    }
    return reviveDates(parsed.content);
  } catch {
    return null;
  }
}

function writeCachedContent(content: PortfolioContent): void {
  try {
    const payload: CachedPayload = { timestamp: Date.now(), content };
    window.sessionStorage.setItem(CONTENT_CACHE_KEY, JSON.stringify(payload));
  } catch {
    // Cache is optional; ignore quota or privacy-mode storage errors.
  }
}

export function invalidateContentCache(): void {
  sharedContentRequest = null;
  try {
    window.sessionStorage.removeItem(CONTENT_CACHE_KEY);
  } catch {
    // Ignore storage errors
  }
  void loadPortfolioContent(true).then((fresh) => {
    contentListeners.forEach((listener) => listener(fresh));
  });
}

function loadPortfolioContent(bypassCache = false): Promise<PortfolioContent> {
  if (!isFirebaseConfigured()) {
    return Promise.resolve(STATIC_DEFAULTS);
  }

  if (!bypassCache) {
    const cached = readCachedContent();
    if (cached) {
      return Promise.resolve(cached);
    }
  }

  if (!sharedContentRequest || bypassCache) {
    sharedContentRequest = (async () => {
      const contentService = await import('../services/content');
      const [
        about,
        fetchedSkills,
        fetchedSkillCategories,
        fetchedProjects,
        fetchedExperiences,
        fetchedEducation,
        fetchedAchievements,
        fetchedContact,
        fetchedSocialLinks,
        fetchedSummary,
      ] = await Promise.all([
        contentService.getAbout(),
        contentService.getSkills(),
        contentService.getSkillCategories(),
        contentService.getProjects(),
        contentService.getExperiences(),
        contentService.getEducation(),
        contentService.getAchievements(),
        contentService.getContactInfo(),
        contentService.getSocialLinks(),
        contentService.getSummary(),
      ]);
      const loaded: PortfolioContent = {
        about,
        skills: fetchedSkills,
        skillCategories: fetchedSkillCategories,
        projects: fetchedProjects,
        experiences: fetchedExperiences,
        education: fetchedEducation,
        achievements: fetchedAchievements,
        contactInfo: fetchedContact,
        socialLinks: fetchedSocialLinks,
        summary: fetchedSummary,
      };
      writeCachedContent(loaded);
      return loaded;
    })().catch((error: unknown) => {
      sharedContentRequest = null;
      throw error;
    });
  }
  return sharedContentRequest;
}

export function useContent() {
  const [content, setContent] = useState<PortfolioContent>(() =>
    isFirebaseConfigured() ? (readCachedContent() ?? STATIC_DEFAULTS) : STATIC_DEFAULTS
  );
  const [isLoading, setIsLoading] = useState<boolean>(() => isFirebaseConfigured());
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const handleUpdate = (updated: PortfolioContent) => {
      setContent(updated);
    };
    contentListeners.add(handleUpdate);

    if (!isFirebaseConfigured()) {
      return () => {
        contentListeners.delete(handleUpdate);
      };
    }

    let cancelled = false;

    async function load() {
      try {
        const loadedContent = await loadPortfolioContent();
        if (!cancelled) {
          setContent(loadedContent);
        }
      } catch (err) {
        if (!cancelled) {
          setError('Failed to load content from Firestore — showing cached data.');
          if (import.meta.env.DEV) console.error('useContent error:', err);
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    }

    // Let the static fallback paint before loading Firestore and App Check.
    const loadTimer = window.setTimeout(() => void load(), 800);
    return () => {
      window.clearTimeout(loadTimer);
      cancelled = true;
      contentListeners.delete(handleUpdate);
    };
  }, []);

  return { content, isLoading, error };
}
