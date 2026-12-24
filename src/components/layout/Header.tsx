import React from 'react';
import { motion } from 'framer-motion';
import { FiArrowDownRight, FiArrowUpRight, FiCpu, FiMapPin } from 'react-icons/fi';
import { SocialLinks } from '@components/ui';
import { useContent } from '@hooks/useContent';
import { downloadGeneratedResume } from '@/utils/resume';

export const Header: React.FC = () => {
  const { content } = useContent();
  const professionalLinks = content.socialLinks.filter((link) =>
    ['GitHub', 'LinkedIn'].includes(link.platform)
  );

  const openAssistant = () => window.dispatchEvent(new Event('portfolio:open-assistant'));

  return (
    <header
      id="top"
      className="hero-shell relative isolate overflow-hidden px-4 pb-16 pt-28 text-white sm:px-6 sm:pb-20 sm:pt-32 lg:min-h-[min(760px,92vh)] lg:px-8 lg:pb-24 lg:pt-24"
    >
      <div aria-hidden="true" className="hero-grid pointer-events-none absolute inset-0 -z-10" />
      <div aria-hidden="true" className="hero-glow hero-glow--one pointer-events-none" />
      <div aria-hidden="true" className="hero-glow hero-glow--two pointer-events-none" />
      <div className="container-custom relative">
        <div className="grid items-center gap-12 lg:grid-cols-[minmax(0,1.1fr)_minmax(300px,0.9fr)] lg:gap-16">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55 }}
            className="max-w-3xl"
          >
            <div className="hero-kicker mb-7">
              <span className="hero-kicker__pulse" aria-hidden="true" />
              {content.summary.title}
            </div>
            <p className="hero-overline">Engineering for the real world</p>
            <h1 className="mt-3 font-[Raleway] text-[clamp(3.4rem,8vw,6.7rem)] font-extrabold leading-[0.95] tracking-[-0.065em]">
              Nimish
              <br />
              <span className="hero-title-accent">Vishnoi</span>
              <span className="hero-title-period" aria-hidden="true">
                .
              </span>
            </h1>
            <p className="mt-7 max-w-2xl text-lg leading-relaxed text-slate-300 sm:text-xl">
              I build full-stack products across C#/.NET, React and AWS, from API and data design
              through delivery and production support.
            </p>

            <div className="mt-9 flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <a href="#projects" className="button-primary">
                Explore selected work <FiArrowDownRight aria-hidden="true" />
              </a>
              <button type="button" onClick={openAssistant} className="button-hero-secondary">
                <FiCpu aria-hidden="true" /> Ask the AI portfolio guide
              </button>
              <button
                type="button"
                onClick={() => void downloadGeneratedResume(content)}
                className="button-hero-link"
              >
                Download résumé <FiArrowUpRight aria-hidden="true" />
              </button>
            </div>

            <div className="mt-11 flex flex-wrap items-center gap-x-7 gap-y-4 border-t border-white/10 pt-6">
              <div className="flex items-center gap-2 text-sm text-slate-300">
                <FiMapPin className="text-cyan-300" aria-hidden="true" />
                {content.contactInfo.location}
              </div>
              <div className="hero-social-links">
                <SocialLinks links={professionalLinks} size="sm" />
              </div>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.7, delay: 0.12 }}
            className="hero-portrait-scene mx-auto w-full max-w-[520px]"
          >
            <div aria-hidden="true" className="hero-orbit hero-orbit--outer" />
            <div aria-hidden="true" className="hero-orbit hero-orbit--inner" />
            <div className="hero-portrait-frame">
              <img
                src="/profile.jpg"
                alt="Nimish Vishnoi"
                width="640"
                height="640"
                fetchPriority="high"
                decoding="async"
                className="hero-portrait"
                onError={(event) => {
                  event.currentTarget.src = '/profile.svg';
                }}
              />
              <div className="hero-portrait-glass" aria-hidden="true" />
            </div>
            <div className="hero-float-card hero-float-card--role">
              <span className="hero-float-label">Current role</span>
              <strong>{content.experiences[0]?.title || 'Staff Engineer'}</strong>
              <span>{content.experiences[0]?.company || 'Nagarro'}</span>
            </div>
            <div className="hero-float-card hero-float-card--stack">
              <span className="hero-float-label">Across the stack</span>
              <div className="hero-stack-tags">
                <span>C# / .NET</span>
                <span>React</span>
                <span>AWS</span>
                <span>SQL</span>
              </div>
            </div>
            <p className="hero-image-caption">Product engineering · architecture · delivery</p>
          </motion.div>
        </div>

        <a
          href="#about"
          className="hero-scroll-cue mt-12 hidden items-center gap-3 text-xs sm:inline-flex"
        >
          <span className="hero-scroll-line" aria-hidden="true" />
          Scroll to explore
        </a>
      </div>
    </header>
  );
};
