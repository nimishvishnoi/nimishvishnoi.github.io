import { describe, expect, it } from 'vitest';
import { groupExperiencesByEmployer } from './groupExperiences';
import type { Experience } from '@types';

const makeExperience = (id: string, company: string, title: string): Experience => ({
  id,
  company,
  title,
  location: 'Noida, India',
  startDate: new Date('2020-01-01'),
  endDate: null,
  description: [],
  technologies: [],
});

describe('groupExperiencesByEmployer', () => {
  it('groups promotion roles under one employer while preserving role order', () => {
    const experiences = [
      makeExperience('staff', 'Nagarro', 'Staff Engineer'),
      makeExperience('associate-staff', 'Nagarro', 'Associate Staff Engineer'),
      makeExperience('senior', 'Nagarro', 'Senior Engineer'),
      makeExperience('analyst', 'Contata Solutions', 'Junior System Analyst'),
    ];

    expect(groupExperiencesByEmployer(experiences)).toEqual([
      {
        company: 'Nagarro',
        location: 'Noida, India',
        roles: experiences.slice(0, 3),
      },
      {
        company: 'Contata Solutions',
        location: 'Noida, India',
        roles: experiences.slice(3),
      },
    ]);
  });

  it('keeps separate locations under separate employer entries', () => {
    const experiences = [
      makeExperience('noida', 'Nagarro', 'Staff Engineer'),
      { ...makeExperience('remote', 'Nagarro', 'Senior Engineer'), location: 'Remote' },
    ];

    expect(groupExperiencesByEmployer(experiences)).toHaveLength(2);
  });
});
