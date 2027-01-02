import type { Achievement } from '../types';
import { achievements } from '../data/achievements';

// Correct only the documented legacy claim, including in cached/remote copies.
// Preserve any later owner-edited record rather than overriding it silently.
export function correctLegacyAchievement(achievement: Achievement): Achievement {
  if (
    achievement.id !== 'sih-2017' ||
    achievement.title !== 'Runner-up in Smart India Hackathon 2017' ||
    achievement.description !==
      'Earned runner-up recognition in SIH 2017, including recognition from the ISRO Chairman.'
  ) {
    return achievement;
  }
  const corrected = achievements.find((item) => item.id === achievement.id);
  return corrected
    ? { ...achievement, title: corrected.title, description: corrected.description }
    : achievement;
}
