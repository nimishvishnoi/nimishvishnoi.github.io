/**
 * Mobile Navigation Component
 */
import React, { useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { FiCpu, FiDownload, FiX } from 'react-icons/fi';
import { navigationLinks } from '@/constants/site';
import { useContent } from '@hooks/useContent';
import { downloadGeneratedResume } from '@/utils/resume';

interface MobileNavProps {
  activeSection: string;
  onClose: () => void;
}

const FOCUSABLE =
  'a[href], button:not([disabled]), textarea, input, select, [tabindex]:not([tabindex="-1"])';

export const MobileNav: React.FC<MobileNavProps> = ({ activeSection, onClose }) => {
  const { content } = useContent();
  const navRef = useRef<HTMLElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    previousFocusRef.current = document.activeElement as HTMLElement | null;
    const first = navRef.current?.querySelector<HTMLElement>(FOCUSABLE);
    first?.focus();

    const handleTab = (event: KeyboardEvent) => {
      if (event.key !== 'Tab' || !navRef.current) return;
      const focusable = Array.from(navRef.current.querySelectorAll<HTMLElement>(FOCUSABLE));
      if (focusable.length === 0) return;
      const firstEl = focusable[0];
      const lastEl = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === firstEl) {
        event.preventDefault();
        lastEl.focus();
      } else if (!event.shiftKey && document.activeElement === lastEl) {
        event.preventDefault();
        firstEl.focus();
      }
    };

    document.addEventListener('keydown', handleTab);
    return () => {
      document.removeEventListener('keydown', handleTab);
      previousFocusRef.current?.focus();
    };
  }, []);

  const handleNavClick = (href: string): void => {
    const element = document.querySelector(href);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
      onClose();
    }
  };

  return (
    <>
      {/* Backdrop */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="fixed inset-0 z-[55] bg-slate-950/45 backdrop-blur-sm lg:hidden"
      />

      {/* Menu */}
      <motion.nav
        ref={navRef}
        id="mobile-navigation"
        role="dialog"
        aria-modal="true"
        aria-label="Primary navigation"
        initial={{ x: '-100%' }}
        animate={{ x: 0 }}
        exit={{ x: '-100%' }}
        transition={{ type: 'spring', stiffness: 300, damping: 30 }}
        className="mobile-nav-surface fixed bottom-0 left-0 top-0 z-[60] w-[min(21rem,86vw)] overflow-y-auto p-5 pt-7 shadow-2xl sm:p-7 lg:hidden"
      >
        <div className="mb-8 flex items-center justify-between">
          <a
            href="#top"
            className="nav-brand"
            aria-label="Nimish Vishnoi, back to top"
            onClick={onClose}
          >
            <span className="nav-brand-mark" aria-hidden="true">
              N
            </span>
            <span>
              <strong>Nimish Vishnoi</strong>
              <small>Staff Engineer</small>
            </span>
          </a>
          <button
            type="button"
            onClick={onClose}
            className="nav-icon-button"
            aria-label="Close navigation"
          >
            <FiX aria-hidden="true" />
          </button>
        </div>
        <ul className="space-y-2">
          {navigationLinks.map((link, index) => (
            <motion.li
              key={link.href}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.3, delay: index * 0.1 }}
            >
              <button
                type="button"
                onClick={() => handleNavClick(link.href)}
                aria-current={activeSection === link.id ? 'location' : undefined}
                className={`mobile-nav-link w-full rounded-xl px-4 py-3 text-left font-accent font-medium smooth-transition ${
                  activeSection === link.id ? 'is-active' : ''
                }`}
              >
                {link.label}
              </button>
            </motion.li>
          ))}

          {/* Download Resume Link */}
          <motion.li
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.3, delay: navigationLinks.length * 0.1 }}
            className="mt-5 space-y-2 border-t border-slate-200 pt-5 dark:border-slate-700"
          >
            <button
              type="button"
              onClick={() => {
                onClose();
                window.dispatchEvent(new Event('portfolio:open-assistant'));
              }}
              className="mobile-nav-action"
            >
              <FiCpu aria-hidden="true" /> Ask the AI portfolio guide
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                void downloadGeneratedResume(content);
              }}
              className="mobile-nav-action mobile-nav-action--primary"
            >
              <FiDownload aria-hidden="true" /> Download résumé
            </button>
          </motion.li>
        </ul>
      </motion.nav>
    </>
  );
};
