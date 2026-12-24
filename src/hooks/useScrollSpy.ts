/**
 * useScrollSpy Hook - Track active section during scroll using rAF throttling
 */
import { useEffect, useState } from 'react';

export const useScrollSpy = (
  sectionIds: readonly string[],
  offset: number = 160
): { activeSection: string } => {
  const [activeSection, setActiveSection] = useState<string>(sectionIds[0] ?? '');

  useEffect(() => {
    if (sectionIds.length === 0) {
      return undefined;
    }

    const sections = sectionIds
      .map((id) => document.getElementById(id))
      .filter((element): element is HTMLElement => element !== null);

    if (sections.length === 0) {
      return undefined;
    }

    let rafId: number | null = null;

    const updateActiveSection = (): void => {
      rafId = null;
      const currentScroll = window.scrollY + offset;
      let currentSection = sections[0].id;

      for (const section of sections) {
        if (currentScroll >= section.offsetTop) {
          currentSection = section.id;
        } else {
          break;
        }
      }

      setActiveSection((previous) => (previous === currentSection ? previous : currentSection));
    };

    const scheduleUpdate = (): void => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(updateActiveSection);
    };

    updateActiveSection();

    window.addEventListener('scroll', scheduleUpdate, { passive: true });
    window.addEventListener('resize', scheduleUpdate, { passive: true });

    return () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
      window.removeEventListener('scroll', scheduleUpdate);
      window.removeEventListener('resize', scheduleUpdate);
    };
  }, [offset, sectionIds]);

  return { activeSection };
};
