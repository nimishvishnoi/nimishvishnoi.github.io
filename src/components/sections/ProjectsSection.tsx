/**
 * Projects Section Component
 */
import React from 'react';
import { SectionTitle, Card, Badge } from '@components/ui';
import { useContent } from '@hooks/useContent';

export const ProjectsSection: React.FC = () => {
  const { content } = useContent();
  const { projects } = content;
  const [filter, setFilter] = React.useState('all');
  const categories = [
    'all',
    ...new Set(projects.map((project) => project.category).filter(Boolean)),
  ];
  const active = categories.includes(filter) ? filter : 'all';
  const visible = projects.filter((project) => active === 'all' || project.category === active);
  return (
    <section
      id="projects"
      className="py-[5rem] px-4 bg-gray-50 dark:bg-slate-900 scroll-mt-24 lg:scroll-mt-20"
    >
      <div className="container-custom">
        <SectionTitle
          title="Selected work"
          subtitle="A selection of applications and web projects from my engineering journey."
        />

        {categories.length > 2 && (
          <div
            role="group"
            aria-label="Filter projects"
            className="flex flex-wrap justify-center gap-2 mb-6"
          >
            {categories.map((category) => (
              <button
                key={category}
                type="button"
                aria-pressed={active === category}
                onClick={() => setFilter(category)}
                className="rounded-full border px-4 py-2 text-gray-800 dark:text-white aria-pressed:bg-blue-700 aria-pressed:text-white"
              >
                {category === 'all'
                  ? 'All projects'
                  : category === 'app'
                    ? 'Applications'
                    : category === 'web'
                      ? 'Web'
                      : category}
              </button>
            ))}
          </div>
        )}
        <p className="sr-only" aria-live="polite">
          Showing {visible.length} {visible.length === 1 ? 'project' : 'projects'}.
        </p>
        <div className="grid grid-cols-1 gap-4 sm:gap-5 lg:grid-cols-2 lg:gap-6">
          {visible.map((project, index) => (
            <Card
              key={project.id}
              delay={(index % 2) * 0.12}
              className="group flex flex-col border border-gray-200/80 transition duration-200 hover:-translate-y-1 hover:border-primary-400/50 hover:shadow-xl hover:shadow-primary-950/5 dark:border-slate-700 dark:hover:border-primary-400/40"
            >
              <div className="mb-4 flex items-start justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <h3 className="text-xl font-[Raleway] font-bold text-gray-900 dark:text-white">
                    {project.title}
                  </h3>
                </div>
                <span className="shrink-0 rounded-full border border-primary-500/20 bg-primary-50 px-3 py-1 text-xs font-semibold text-primary-800 dark:bg-primary-400/10 dark:text-primary-200">
                  {project.year} · {project.category === 'app' ? 'Application' : 'Web'}
                </span>
              </div>

              <p className="mb-5 flex-1 leading-relaxed text-gray-700 dark:text-gray-300">
                {project.description}
              </p>

              <div aria-label="Technologies" className="flex flex-wrap gap-2">
                {project.technologies.map((tech) => (
                  <Badge key={tech} text={tech} variant="secondary" size="sm" />
                ))}
              </div>
              {project.url && /^https:\/\//iu.test(project.url) && (
                <a
                  href={project.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline text-blue-700 dark:text-blue-300"
                >
                  View {project.title}
                </a>
              )}
            </Card>
          ))}
        </div>
        <p className="mt-6 text-center text-blue-700 dark:text-blue-300">
          <a className="underline" href="https://github.com/nimishvishnoi/nimishvishnoi.github.io">
            View this portfolio’s source on GitHub
          </a>
        </p>
      </div>
    </section>
  );
};
