/**
 * Header Component
 */
import React from 'react';
import { motion } from 'framer-motion';
import { SocialLinks } from '@components/ui';
import { downloadGeneratedResume } from '@/utils/resume';
import { useContent } from '@hooks/useContent';

export const Header: React.FC = () => {
  const { content } = useContent();
  const professionalLinks = content.socialLinks.filter((link) =>
    ['GitHub', 'LinkedIn'].includes(link.platform)
  );

  return (
    <header className="relative isolate overflow-hidden bg-slate-950 px-4 pb-12 pt-24 text-white sm:pb-16 lg:pt-16">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_78%_22%,rgba(45,212,191,0.16),transparent_34%),radial-gradient(ellipse_at_10%_100%,rgba(59,130,246,0.13),transparent_36%)]"
      />
      <div className="container-custom">
        <div className="grid items-center gap-8 sm:gap-10 lg:grid-cols-[minmax(0,1fr)_auto] lg:gap-16">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="max-w-3xl"
          >
            <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-primary-300/25 bg-primary-300/10 px-3 py-1.5 text-sm font-semibold text-primary-200">
              <span aria-hidden="true" className="h-2 w-2 rounded-full bg-emerald-400" />
              {content.summary.title}
            </p>
            <h1 className="font-[Raleway] text-4xl font-bold tracking-tight sm:text-5xl lg:text-6xl">
              Nimish Vishnoi
            </h1>
            <p className="mt-4 max-w-2xl text-lg leading-relaxed text-slate-300 sm:text-xl">
              I build full-stack products across C#/.NET, React and AWS, from API and data design
              through delivery and production support.
            </p>
            <div className="mt-7 flex flex-col gap-3 sm:flex-row">
              <a
                href="#projects"
                className="inline-flex min-h-12 items-center justify-center rounded-xl bg-primary-500 px-5 font-bold text-slate-950 transition hover:bg-primary-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950"
              >
                Explore selected work
              </a>
              <a
                href="#contact"
                className="inline-flex min-h-12 items-center justify-center rounded-xl border border-white/20 bg-white/5 px-5 font-semibold text-white transition hover:border-white/40 hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-300"
              >
                Get in touch
              </a>
              <button
                type="button"
                onClick={() => {
                  void downloadGeneratedResume();
                }}
                className="inline-flex min-h-12 items-center justify-center rounded-xl px-4 font-semibold text-slate-200 underline decoration-white/30 underline-offset-4 transition hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-300"
              >
                Download résumé
              </button>
            </div>
          </motion.div>

          <div className="flex items-center gap-5 border-t border-white/10 pt-6 sm:gap-6 lg:flex-col lg:border-l lg:border-t-0 lg:pl-10 lg:pt-0">
            <img
              src="/profile.jpg"
              alt="Nimish Vishnoi"
              width="128"
              height="128"
              fetchPriority="high"
              decoding="async"
              className="h-20 w-20 shrink-0 rounded-2xl border border-white/20 object-cover shadow-2xl shadow-primary-500/10 sm:h-24 sm:w-24 lg:h-32 lg:w-32"
              onError={(event) => {
                event.currentTarget.src = '/profile.svg';
              }}
            />
            <div className="lg:text-center">
              <p className="font-semibold text-white">{content.contactInfo.location}</p>
              <p className="mt-1 text-sm text-slate-400">
                Full-stack engineering · Cloud · Delivery
              </p>
              <div className="mt-3 flex gap-3 lg:justify-center">
                <SocialLinks links={professionalLinks} size="sm" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};
