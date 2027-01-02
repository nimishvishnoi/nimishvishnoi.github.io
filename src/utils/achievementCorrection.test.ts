import { describe, expect, it } from 'vitest';
import { correctLegacyAchievement } from './achievementCorrection';

const legacy = {
  id: 'sih-2017',
  title: 'Runner-up in Smart India Hackathon 2017',
  description:
    'Earned runner-up recognition in SIH 2017, including recognition from the ISRO Chairman.',
  organization: 'Smart India Hackathon organized by the Government of India',
  year: '2017',
};

describe('documented legacy achievement correction', () => {
  it('normalizes the exact outdated public claim without altering other fields', () => {
    expect(correctLegacyAchievement(legacy)).toMatchObject({
      id: legacy.id,
      title: 'Finalist in Smart India Hackathon 2017',
      organization: legacy.organization,
      year: '2017',
    });
    expect(correctLegacyAchievement(legacy).description).not.toContain('runner-up');
  });

  it('preserves later edits and unrelated records', () => {
    const edited = { ...legacy, description: 'Owner-reviewed description' };
    expect(correctLegacyAchievement(edited)).toBe(edited);
    const unrelated = { ...legacy, id: 'different' };
    expect(correctLegacyAchievement(unrelated)).toBe(unrelated);
  });
});
