/**
 * About Section Component
 */
import React from 'react';
import { SectionTitle, Card } from '@components/ui';
import { useContent } from '@hooks/useContent';
import { ProfileDetails } from './ProfileDetails';

export const AboutSection: React.FC = () => {
  const { content } = useContent();
  const { about } = content;

  return (
    <section id="about" className="py-[5rem] px-4 scroll-mt-24 lg:scroll-mt-20">
      <div className="container-custom">
        <SectionTitle title={about.title} />

        <div className="grid grid-cols-1 gap-4 sm:gap-6 md:grid-cols-2 md:gap-8">
          {about.fullDescription.map((paragraph, index) => (
            <Card key={paragraph} delay={index * 0.15} className="h-full">
              <p className="break-words text-gray-700 dark:text-gray-300 leading-relaxed text-base sm:text-lg">
                {paragraph}
              </p>
            </Card>
          ))}
        </div>

        <div className="mt-6 grid gap-4 rounded-2xl border border-primary-500/20 bg-gradient-to-br from-primary-50 to-white p-5 dark:from-slate-800 dark:to-slate-800/70 sm:p-7">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.14em] text-primary-700 dark:text-primary-300">
                At a glance
              </p>
              <p className="mt-1 text-gray-700 dark:text-gray-300">
                Engineering across product development, technical leadership and reliable delivery.
              </p>
            </div>
            <a
              href="#contact"
              className="min-h-11 self-start rounded-lg px-4 py-2.5 font-semibold text-primary-700 underline decoration-primary-500/50 underline-offset-4 hover:text-primary-900 dark:text-primary-300 dark:hover:text-primary-200 sm:self-auto"
            >
              Contact Nimish
            </a>
          </div>
          <ProfileDetails
            contactInfo={content.contactInfo}
            experiences={content.experiences}
            className="grid gap-4 border-t border-primary-900/10 pt-5 sm:grid-cols-2 xl:grid-cols-4 dark:border-white/10"
          />
        </div>
      </div>
    </section>
  );
};
