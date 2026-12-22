import React from 'react';
import { motion } from 'framer-motion';
import { FaMoon, FaSun } from 'react-icons/fa';
import { FiCpu, FiMenu, FiX } from 'react-icons/fi';

interface MobileHeaderProps {
  darkMode: boolean;
  onToggleDarkMode: () => void;
  mobileNavOpen: boolean;
  onToggleMobileNav: () => void;
}

export const MobileHeader: React.FC<MobileHeaderProps> = ({
  darkMode,
  onToggleDarkMode,
  mobileNavOpen,
  onToggleMobileNav,
}) => (
  <motion.header
    initial={{ opacity: 0, y: -12 }}
    animate={{ opacity: 1, y: 0 }}
    className="mobile-site-header fixed inset-x-0 top-0 z-50 flex h-[4.5rem] items-center justify-between px-4 lg:hidden"
  >
    <a href="#top" className="nav-brand" aria-label="Nimish Vishnoi, back to top">
      <span className="nav-brand-mark" aria-hidden="true">
        N
      </span>
      <span>
        <strong>Nimish Vishnoi</strong>
        <small>Staff Engineer</small>
      </span>
    </a>
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={onToggleDarkMode}
        aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
        aria-pressed={darkMode}
        className="nav-icon-button"
      >
        {darkMode ? <FaSun aria-hidden="true" /> : <FaMoon aria-hidden="true" />}
      </button>
      <button
        type="button"
        onClick={() => window.dispatchEvent(new Event('portfolio:open-assistant'))}
        aria-label="Open AI portfolio assistant"
        className="nav-icon-button"
      >
        <FiCpu aria-hidden="true" />
      </button>
      <button
        type="button"
        onClick={onToggleMobileNav}
        className="nav-icon-button"
        aria-label={mobileNavOpen ? 'Close navigation' : 'Open navigation'}
        aria-controls="mobile-navigation"
        aria-expanded={mobileNavOpen}
      >
        {mobileNavOpen ? <FiX aria-hidden="true" /> : <FiMenu aria-hidden="true" />}
      </button>
    </div>
  </motion.header>
);
