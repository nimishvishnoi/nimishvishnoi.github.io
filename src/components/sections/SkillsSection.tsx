import React, { useMemo, useState } from 'react';
import { FiSearch, FiX } from 'react-icons/fi';
import { SectionTitle } from '@components/ui';
import type { Skill } from '@types';
import { useContent } from '@hooks/useContent';

export const SkillsSection: React.FC = () => {
  const { content } = useContent();
  const { skills, skillCategories } = content;
  const [search, setSearch] = useState('');

  const groupedSkills = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return skills
      .filter((skill) => !needle || skill.name.toLowerCase().includes(needle))
      .reduce(
        (groups, skill) => {
          (groups[skill.category] ??= []).push(skill);
          return groups;
        },
        {} as Record<string, Skill[]>
      );
  }, [search, skills]);

  const count = Object.values(groupedSkills).reduce((total, items) => total + items.length, 0);

  return (
    <section
      id="skills"
      className="section-surface section-surface--soft scroll-mt-24 px-4 py-20 sm:px-6 sm:py-24 lg:px-8"
    >
      <div className="container-custom">
        <div className="skills-heading-row">
          <SectionTitle
            eyebrow="02 / Toolkit"
            title="Tools for the full journey."
            subtitle="A practical mix of application development, data and delivery technologies."
          />
          <label className="skill-search">
            <FiSearch aria-hidden="true" />
            <span className="sr-only">Search skills</span>
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Find a skill"
            />
            {search && (
              <button type="button" onClick={() => setSearch('')} aria-label="Clear skill search">
                <FiX aria-hidden="true" />
              </button>
            )}
          </label>
        </div>

        <p className="sr-only" aria-live="polite">
          {count} {count === 1 ? 'skill' : 'skills'} found.
        </p>
        {count > 0 ? (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {Object.entries(groupedSkills).map(([category, categorySkills], index) => (
              <article
                key={category}
                className="skill-category-card"
                style={{ animationDelay: `${index * 55}ms` }}
              >
                <div className="mb-5 flex items-start justify-between gap-3">
                  <div>
                    <p className="section-eyebrow mb-2">
                      Category {String(index + 1).padStart(2, '0')}
                    </p>
                    <h3>{skillCategories[category as keyof typeof skillCategories] || category}</h3>
                  </div>
                  <span className="skill-count">{categorySkills.length}</span>
                </div>
                <ul className="skill-list">
                  {categorySkills.map((skill) => (
                    <li key={skill.id}>
                      <span className="skill-name">{skill.name}</span>
                      {skill.proficiency && (
                        <span className="skill-level">{skill.proficiency}</span>
                      )}
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        ) : (
          <div className="empty-state">No skills match “{search}”. Try a different term.</div>
        )}
      </div>
    </section>
  );
};
