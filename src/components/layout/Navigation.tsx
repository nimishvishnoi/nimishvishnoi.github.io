import React from 'react';
import { motion } from 'framer-motion';
import { FaMoon, FaSun } from 'react-icons/fa';
import { FiCpu, FiDownload } from 'react-icons/fi';
import { navigationLinks } from '@/constants/site';
import { useContent } from '@hooks/useContent';
import { downloadGeneratedResume } from '@/utils/resume';

interface NavigationProps {
  activeSection?: string;
  onLinkClick?: () => void;
  darkMode: boolean;
  onToggleDarkMode: () => void;
}

export const Navigation: React.FC<NavigationProps> = ({
  activeSection,
  onLinkClick,
  darkMode,
  onToggleDarkMode,
}) => {
  const { content } = useContent();
  const openAssistant = () => window.dispatchEvent(new Event('portfolio:open-assistant'));

  const handleClick = (href: string): void => {
    document.querySelector(href)?.scrollIntoView({ behavior: 'smooth' });
    onLinkClick?.();
  };

  return (
    <nav aria-label="Primary navigation" className="site-nav sticky top-0 z-40 hidden lg:block">
      <div className="container-custom flex items-center justify-between gap-5 py-3">
        <a href="#top" className="nav-brand" aria-label="Nimish Vishnoi, back to top">
          <span className="nav-brand-mark" aria-hidden="true">
            N
          </span>
          <span>
            <strong>Nimish Vishnoi</strong>
            <small>Staff Engineer</small>
          </span>
        </a>

        <ul className="flex items-center gap-1">
          {navigationLinks.map((link, index) => (
            <motion.li
              key={link.href}
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.28, delay: index * 0.035 }}
            >
              <button
                type="button"
                onClick={() => handleClick(link.href)}
                aria-current={activeSection === link.id ? 'location' : undefined}
                className="nav-link"
              >
                {link.label}
              </button>
            </motion.li>
          ))}
        </ul>

        <div className="flex shrink-0 items-center gap-2">
          <button type="button" onClick={openAssistant} className="nav-ai-button">
            <FiCpu aria-hidden="true" /> Ask AI
          </button>
          <button
            type="button"
            onClick={() => void downloadGeneratedResume(content)}
            aria-label="Download résumé PDF"
            title="Download résumé PDF"
            className="nav-icon-button"
          >
            <FiDownload aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={onToggleDarkMode}
            aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
            aria-pressed={darkMode}
            title={darkMode ? 'Light mode' : 'Dark mode'}
            className="nav-icon-button"
          >
            {darkMode ? <FaSun aria-hidden="true" /> : <FaMoon aria-hidden="true" />}
          </button>
        </div>
      </div>
    </nav>
  );
};
