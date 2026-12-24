/**
 * Experience Section Component
 */
import React from 'react';
import { motion } from 'framer-motion';
import { SectionTitle, Card, Badge } from '@components/ui';
import { useContent } from '@hooks/useContent';
import { resumeFileUrl } from '@/constants/site';
import { downloadGeneratedResume } from '@/utils/resume';
import { formatDate, formatDateRange } from '@/utils';
import { groupExperiencesByEmployer } from '@/utils/groupExperiences';
import { ProfileDetails } from './ProfileDetails';

export const ResumeSection: React.FC = () => {
  const { content } = useContent();
  const { experiences, education, achievements, contactInfo, summary } = content;
  const experienceGroups = groupExperiencesByEmployer(experiences);

  return (
    <section
      id="resume"
      className="section-surface scroll-mt-24 px-4 py-20 sm:px-6 sm:py-24 lg:px-8"
    >
      <div className="container-custom">
        <SectionTitle
          eyebrow="03 / Experience"
          title="Growing through the work."
          subtitle="A progression from hands-on software engineering to technical leadership, with each Nagarro promotion shown under one employer."
        />

        {/* Summary */}
        <Card className="mb-12">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div>
              <h3 className="text-2xl font-[Raleway] font-bold mb-2">{summary.name}</h3>
              <p className="text-primary-600 dark:text-primary-400 font-accent mb-4">
                {summary.title}
              </p>
              <p className="text-gray-700 dark:text-gray-300 leading-relaxed">{summary.bio}</p>
            </div>

            <ProfileDetails
              contactInfo={contactInfo}
              experiences={experiences}
              className="space-y-4"
            />
          </div>
        </Card>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8">
          {/* Education */}
          <div>
            <h3 className="text-2xl font-[Raleway] font-bold mb-6 text-primary-600 dark:text-primary-400">
              Education
            </h3>
            {education.map((edu, index) => (
              <Card key={edu.id} delay={index * 0.2} className="mb-4">
                <h4 className="text-lg font-bold text-gray-900 dark:text-white">{edu.degree}</h4>
                <p className="text-primary-600 dark:text-primary-400 font-accent mb-2">
                  {edu.field}
                </p>
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                  {edu.institution} • {edu.location}
                </p>
                <p className="text-sm font-semibold text-gray-700 dark:text-gray-300">
                  {edu.periodLabel ?? `${formatDate(edu.startDate)} - ${formatDate(edu.endDate)}`}
                </p>
              </Card>
            ))}

            {/* Achievements */}
            <div className="mt-12">
              <h3 className="text-2xl font-[Raleway] font-bold mb-6 text-primary-600 dark:text-primary-400">
                Achievements & Certifications
              </h3>
              <div className="grid gap-6">
                {achievements.map((achievement, index) => (
                  <Card key={achievement.id} delay={index * 0.2}>
                    <h4 className="text-lg font-bold text-gray-900 dark:text-white mb-2">
                      {achievement.title}
                    </h4>
                    <p className="text-primary-600 dark:text-primary-400 font-accent mb-2">
                      {achievement.organization} • {achievement.year}
                    </p>
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      {achievement.description}
                    </p>
                  </Card>
                ))}
              </div>
            </div>
          </div>

          {/* Experience */}
          <div>
            <h3 className="text-2xl font-[Raleway] font-bold mb-6 text-primary-600 dark:text-primary-400">
              Professional Experience
            </h3>
            {experienceGroups.map((group, index) => (
              <Card key={group.company} delay={index * 0.2} className="mb-4">
                <h4 className="text-lg font-bold text-gray-900 dark:text-white">{group.company}</h4>
                <p className="mb-4 text-sm text-primary-600 dark:text-primary-400">
                  {group.location}
                </p>
                {group.roles.map((exp) => (
                  <div
                    key={exp.id}
                    className="border-t border-gray-200 py-4 first:border-0 first:pt-0 dark:border-slate-700"
                  >
                    <p className="text-base font-bold text-gray-900 dark:text-white">{exp.title}</p>
                    <p className="mb-3 text-sm font-semibold text-gray-700 dark:text-gray-300">
                      {formatDateRange(exp.startDate, exp.endDate)}
                    </p>

                    <ul className="mb-4 space-y-2">
                      {exp.description.map((item, i) => (
                        <li key={i} className="text-sm text-gray-600 dark:text-gray-400 flex gap-2">
                          <span className="text-primary-600 dark:text-primary-400">▸</span>
                          {item}
                        </li>
                      ))}
                    </ul>

                    <div className="flex flex-wrap gap-2">
                      {exp.technologies.map((tech) => (
                        <Badge key={tech} text={tech} variant="secondary" size="sm" />
                      ))}
                    </div>
                  </div>
                ))}
              </Card>
            ))}
          </div>
        </div>

        {/* Download Resume */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="mt-12 flex flex-col sm:flex-row items-center justify-center gap-4"
        >
          <button
            type="button"
            onClick={() => {
              void downloadGeneratedResume(content);
            }}
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-primary-600 to-secondary-600 px-8 py-3 text-center font-accent font-bold text-white smooth-transition hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2 focus-visible:ring-offset-white dark:focus-visible:ring-offset-slate-900 sm:w-auto"
          >
            Download Resume PDF
          </button>
          <a
            href={resumeFileUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-slate-300 px-8 py-3 text-center font-accent font-semibold text-slate-800 smooth-transition hover:border-primary-500 hover:text-primary-600 dark:border-slate-600 dark:text-slate-100 dark:hover:border-primary-400 dark:hover:text-primary-300 sm:w-auto"
          >
            Preview Static PDF
          </a>
        </motion.div>
      </div>
    </section>
  );
};
