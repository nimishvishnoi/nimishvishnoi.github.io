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
        <SectionTitle title="Projects" subtitle="Showcase of work and expertise" />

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
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5 md:gap-6">
          {visible.map((project, index) => (
            <Card key={project.id} delay={(index % 2) * 0.2} className="flex flex-col">
              <div className="flex items-start justify-between mb-4">
                <div className="flex-1">
                  <h3 className="text-xl font-[Raleway] font-bold text-gray-900 dark:text-white">
                    {project.title}
                  </h3>
                  <p className="text-sm text-gray-600 dark:text-gray-400 font-accent">
                    {project.year}
                  </p>
                </div>
              </div>

              <p className="text-gray-700 dark:text-gray-300 mb-4 flex-1 leading-relaxed">
                {project.description}
              </p>

              <div className="flex flex-wrap gap-2 mb-4">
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
