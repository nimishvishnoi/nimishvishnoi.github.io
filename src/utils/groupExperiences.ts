import type { Experience } from '@types';

export interface ExperienceGroup {
  company: string;
  location: string;
  roles: Experience[];
}

export const groupExperiencesByEmployer = (experiences: Experience[]): ExperienceGroup[] => {
  const groups = new Map<string, ExperienceGroup>();

  experiences.forEach((experience) => {
    const key = `${experience.company}\u0000${experience.location}`;
    const group = groups.get(key);

    if (group) {
      group.roles.push(experience);
      return;
    }

    groups.set(key, {
      company: experience.company,
      location: experience.location,
      roles: [experience],
    });
  });

  return [...groups.values()];
};
