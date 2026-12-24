import React, { useMemo, useState } from 'react';
import { FiArrowUpRight, FiCode, FiLayers } from 'react-icons/fi';
import { SectionTitle } from '@components/ui';
import { useContent } from '@hooks/useContent';
import analytics from '@services/analytics';

const filterLabels: Record<string, string> = {
  all: 'All work',
  web: 'Web products',
  app: 'Applications',
  card: 'Other',
};

const categoryLabels: Record<string, string> = {
  web: 'Web product',
  app: 'Application',
  card: 'Other',
};

export const ProjectsSection: React.FC = () => {
  const { content } = useContent();
  const [filter, setFilter] = useState('all');
  const categories = useMemo(
    () => ['all', ...new Set(content.projects.map((project) => project.category))],
    [content.projects]
  );
  const visibleProjects = useMemo(
    () =>
      [...content.projects]
        .filter((project) => filter === 'all' || project.category === filter)
        .sort(
          (first, second) => second.year - first.year || first.title.localeCompare(second.title)
        ),
    [content.projects, filter]
  );

  return (
    <section
      id="projects"
      className="project-showcase relative scroll-mt-24 overflow-hidden px-4 py-20 text-white sm:px-6 sm:py-24 lg:px-8"
    >
      <div aria-hidden="true" className="project-showcase-glow" />
      <div className="container-custom relative">
        <div className="projects-heading-row">
          <SectionTitle
            eyebrow="04 / Selected work"
            title="Built for real-world use."
            subtitle="A selection of applications and web projects across product, business and data workflows."
          />
          <div role="group" aria-label="Filter projects" className="project-filters">
            {categories.map((option) => (
              <button
                key={option}
                type="button"
                aria-pressed={filter === option}
                onClick={() => setFilter(option)}
              >
                {filterLabels[option] || option}
              </button>
            ))}
          </div>
        </div>

        <p className="sr-only" aria-live="polite">
          Showing {visibleProjects.length} {visibleProjects.length === 1 ? 'project' : 'projects'}.
        </p>

        <div className="project-grid">
          {visibleProjects.map((project, index) => {
            const isFeatured = filter === 'all' && index === 0;
            return (
              <article
                key={project.id}
                className={`project-card ${isFeatured ? 'project-card--featured' : ''}`}
              >
                <div className="project-card-topline">
                  <span className="project-card-index">
                    WORK / {String(index + 1).padStart(2, '0')}
                  </span>
                  <span className="project-card-symbol" aria-hidden="true">
                    {project.category === 'web' ? <FiCode /> : <FiLayers />}
                  </span>
                </div>
                <div className="project-card-meta">
                  <span>{project.year}</span>
                  <span aria-hidden="true">/</span>
                  <span>{categoryLabels[project.category] ?? 'Other'}</span>
                </div>
                <h3>{project.title}</h3>
                <p className="project-card-description">{project.description}</p>
                <ul className="project-tech-list" aria-label={`${project.title} technologies`}>
                  {project.technologies.map((technology) => (
                    <li key={technology}>{technology}</li>
                  ))}
                </ul>
                {project.url && /^https:\/\//iu.test(project.url) && (
                  <a
                    href={project.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => {
                      void analytics.logProjectClick(project.id, project.title);
                    }}
                    className="project-card-link"
                  >
                    View {project.title} <FiArrowUpRight aria-hidden="true" />
                  </a>
                )}
              </article>
            );
          })}
        </div>
        <p className="mt-8 text-sm text-slate-400">
          More source and experiments on{' '}
          <a
            className="font-semibold text-cyan-200 underline decoration-cyan-300/40 underline-offset-4 hover:text-white"
            href="https://github.com/nimishvishnoi"
            target="_blank"
            rel="noopener noreferrer"
          >
            GitHub <FiArrowUpRight className="inline" aria-hidden="true" />
          </a>
          .
        </p>
      </div>
    </section>
  );
};
