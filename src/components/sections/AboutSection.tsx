import React from 'react';
import { FiActivity, FiLayers, FiMessageSquare } from 'react-icons/fi';
import { SectionTitle } from '@components/ui';
import { useContent } from '@hooks/useContent';

const engineeringFocus = [
  {
    icon: FiLayers,
    label: 'Product engineering',
    description: 'C#/.NET services, React interfaces, APIs and data design.',
  },
  {
    icon: FiActivity,
    label: 'Reliable delivery',
    description: 'Automation, testing and production-minded engineering.',
  },
  {
    icon: FiMessageSquare,
    label: 'Technical leadership',
    description: 'Architecture guidance, code reviews and team collaboration.',
  },
];

export const AboutSection: React.FC = () => {
  const { content } = useContent();
  const { about } = content;

  return (
    <section
      id="about"
      className="section-surface scroll-mt-24 px-4 py-20 sm:px-6 sm:py-24 lg:px-8"
    >
      <div className="container-custom">
        <SectionTitle
          eyebrow="01 / Profile"
          title="Build the whole system."
          subtitle="From the first product question to the details that keep software dependable in production."
        />

        <div className="grid gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16">
          <div>
            <p className="text-lg leading-relaxed text-slate-700 dark:text-slate-300 sm:text-xl">
              {about.fullDescription[0] || about.description}
            </p>
            {about.fullDescription[1] && (
              <p className="mt-5 border-l-2 border-cyan-500/60 pl-5 text-base leading-relaxed text-slate-600 dark:text-slate-400">
                {about.fullDescription[1]}
              </p>
            )}
            <a href="#resume" className="text-link mt-7 inline-flex items-center gap-2">
              Explore my engineering experience <span aria-hidden="true">↗</span>
            </a>
          </div>

          <div className="grid gap-3 sm:grid-cols-3 lg:gap-4">
            {engineeringFocus.map(({ icon: Icon, label, description }, index) => (
              <article key={label} className="focus-card">
                <div className="focus-card-icon" aria-hidden="true">
                  <Icon />
                </div>
                <p className="focus-card-index">0{index + 1}</p>
                <h3>{label}</h3>
                <p>{description}</p>
              </article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
