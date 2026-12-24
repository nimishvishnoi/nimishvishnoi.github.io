/**
 * Main App Component
 */
import React, { Suspense, lazy, useCallback, useEffect } from 'react';
import { motion, AnimatePresence, MotionConfig } from 'framer-motion';
import { Header, Navigation, MobileHeader, MobileNav, ScrollToTopButton } from '@components/layout';
import {
  AboutSection,
  SkillsSection,
  ResumeSection,
  ProjectsSection,
  ContactSection,
} from '@components/sections';
import { useScrollSpy, useMobileNav, useDarkMode, useContent } from '@hooks';
import { useAppState } from '@hooks/useAppState';
import { sectionIds } from '@/constants/site';
import { ErrorBoundary } from '@components/ErrorBoundary';
import { MessageToast } from '@components/ui/MessageToast';
import { updateSEOMetadata, seoDefaults } from '@/utils/seo';
import { downloadGeneratedResume } from '@/utils/resume';
import analytics from '@services/analytics';
import { useTranslation } from 'react-i18next';
import { PersonalAssistant } from './components/PersonalAssistant';
import { CommandPalette } from './components/CommandPalette';

const AdminPanel = lazy(() =>
  import('@components/admin/AdminPanel').then((mod) => ({ default: mod.AdminPanel }))
);

const AppContent: React.FC = () => {
  const { activeSection } = useScrollSpy(sectionIds);
  const { content } = useContent();
  useEffect(() => {
    const hash = window.location.hash.slice(1);
    const target = hash === 'portfolio' ? 'projects' : hash;
    if (sectionIds.some((id) => id === target)) document.getElementById(target)?.scrollIntoView();
  }, []);
  const { mobileNavOpen, toggleMobileNav, closeMobileNav } = useMobileNav();
  const { darkMode, toggleDarkMode } = useDarkMode();
  const { state, dispatch } = useAppState();
  const { i18n } = useTranslation();
  const { language: i18nLanguage, changeLanguage } = i18n;
  const currentYear = new Date().getFullYear();

  const openAdmin = useCallback(() => {
    dispatch({ type: 'TOGGLE_ADMIN_PANEL' });
  }, [dispatch]);

  const openAssistant = useCallback(() => {
    window.dispatchEvent(new Event('portfolio:open-assistant'));
  }, []);

  const handleDownloadResume = useCallback(() => {
    void downloadGeneratedResume(content);
  }, [content]);

  const handleCopyEmail = useCallback(() => {
    void navigator.clipboard
      .writeText(content.contactInfo.email)
      .then(() => {
        dispatch({ type: 'SET_SUCCESS_MESSAGE', payload: 'Email copied to clipboard.' });
      })
      .catch(() => {
        dispatch({
          type: 'SET_ERROR',
          payload: {
            message: 'Could not copy email. Please copy it manually.',
            type: 'error',
            timestamp: Date.now(),
          },
        });
      });
  }, [content.contactInfo.email, dispatch]);

  // Global shortcut: Ctrl+Shift+A / Cmd+Shift+A to open Admin Panel
  useEffect(() => {
    const handleAdminShortcut = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.shiftKey && event.key.toLowerCase() === 'a') {
        event.preventDefault();
        openAdmin();
      }
    };
    window.addEventListener('keydown', handleAdminShortcut);
    return () => window.removeEventListener('keydown', handleAdminShortcut);
  }, [openAdmin]);

  // The portfolio is a single page. Keep search and share metadata stable.
  useEffect(() => {
    updateSEOMetadata(seoDefaults);
  }, []);

  // Retain section-level analytics independently of the document metadata.
  useEffect(() => {
    void analytics.logPageView(activeSection || 'home');
  }, [activeSection]);

  // Handle language changes
  useEffect(() => {
    if (state.selectedLanguage !== i18nLanguage) {
      void changeLanguage(state.selectedLanguage);
    }
  }, [state.selectedLanguage, i18nLanguage, changeLanguage]);

  // Close messages after 5 seconds
  useEffect(() => {
    if (state.error || state.successMessage) {
      const timer = setTimeout(() => {
        dispatch({ type: 'CLEAR_MESSAGES' });
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [state.error, state.successMessage, dispatch]);

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen overflow-x-hidden">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[80] focus:rounded-lg focus:bg-primary-600 focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white focus:shadow-lg"
        >
          Skip to main content
        </a>

        {/* Header */}
        <Header />

        {/* Mobile Header */}
        <MobileHeader
          darkMode={darkMode}
          onToggleDarkMode={toggleDarkMode}
          mobileNavOpen={mobileNavOpen}
          onToggleMobileNav={toggleMobileNav}
        />

        {/* Navigation */}
        <Navigation
          activeSection={activeSection}
          darkMode={darkMode}
          onToggleDarkMode={toggleDarkMode}
        />

        {/* Mobile Navigation */}
        <AnimatePresence>
          {mobileNavOpen && <MobileNav activeSection={activeSection} onClose={closeMobileNav} />}
        </AnimatePresence>

        {/* Main Content - Add padding-top for mobile header */}
        <main
          id="main-content"
          tabIndex={-1}
          className="site-main pt-16 text-gray-900 smooth-transition dark:text-white lg:pt-0"
        >
          {/* About Section */}
          <motion.div
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            transition={{ duration: 0.6 }}
            viewport={{ once: true, margin: '-100px' }}
          >
            <AboutSection />
          </motion.div>

          {/* Skills Section */}
          <motion.div
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            transition={{ duration: 0.6 }}
            viewport={{ once: true, margin: '-100px' }}
          >
            <SkillsSection />
          </motion.div>

          {/* Resume Section */}
          <motion.div
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            transition={{ duration: 0.6 }}
            viewport={{ once: true, margin: '-100px' }}
          >
            <ResumeSection />
          </motion.div>

          {/* Projects Section */}
          <motion.div
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            transition={{ duration: 0.6 }}
            viewport={{ once: true, margin: '-100px' }}
          >
            <ProjectsSection />
          </motion.div>

          {/* Contact Section */}
          <motion.div
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            transition={{ duration: 0.6 }}
            viewport={{ once: true, margin: '-100px' }}
          >
            <ContactSection />
          </motion.div>

          {/* Footer */}
          <motion.footer
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            transition={{ duration: 0.6 }}
            viewport={{ once: true }}
            className="site-footer px-4 py-9 sm:px-6 lg:px-8"
          >
            <div className="container-custom">
              <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
                <a href="#top" className="nav-brand" aria-label="Back to top">
                  <span className="nav-brand-mark" aria-hidden="true">
                    N
                  </span>
                  <span>
                    <strong>Nimish Vishnoi</strong>
                    <small>Staff Engineer · Noida, India</small>
                  </span>
                </a>
                <nav
                  aria-label="Footer navigation"
                  className="flex flex-wrap gap-x-5 gap-y-2 text-sm"
                >
                  <a href="#projects">Selected work</a>
                  <a href="#resume">Experience</a>
                  <a href="#contact">Contact</a>
                  <a
                    href="https://www.linkedin.com/in/nimishvishnoi"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    LinkedIn ↗
                  </a>
                  <button
                    type="button"
                    onClick={() =>
                      window.dispatchEvent(new Event('portfolio:open-command-palette'))
                    }
                    className="text-left text-xs opacity-75 transition-opacity hover:opacity-100"
                    title="Open command palette (Ctrl+K)"
                  >
                    ⌘K Commands
                  </button>
                  <button
                    type="button"
                    onClick={openAdmin}
                    className="text-left text-xs opacity-60 transition-opacity hover:opacity-100"
                    aria-label="Open admin panel"
                  >
                    Admin
                  </button>
                </nav>
              </div>
              <div className="site-footer-bottom mt-7 flex flex-col gap-2 border-t pt-4 text-xs sm:flex-row sm:items-center sm:justify-between">
                <p>© {currentYear} Nimish Vishnoi. Built with React and TypeScript.</p>
                <a href="#top">Back to top ↑</a>
              </div>
            </div>
          </motion.footer>
        </main>

        {/* Scroll to Top Button (stacked above AI Assistant) */}
        <ScrollToTopButton />

        {/* Personal AI Portfolio Assistant */}
        <PersonalAssistant />

        {/* Command Palette (Ctrl+K / Cmd+K) */}
        <CommandPalette
          darkMode={darkMode}
          onToggleDarkMode={toggleDarkMode}
          onOpenAssistant={openAssistant}
          onDownloadResume={handleDownloadResume}
          onOpenAdmin={openAdmin}
          onCopyEmail={handleCopyEmail}
        />

        {/* Admin Panel (lazy-loaded only when opened) */}
        {state.adminPanelOpen && (
          <Suspense fallback={null}>
            <AdminPanel />
          </Suspense>
        )}

        {/* Message Toasts */}
        {state.error && (
          <MessageToast
            message={state.error.message}
            type={state.error.type as 'error' | 'info' | 'success'}
            onClose={() => dispatch({ type: 'SET_ERROR', payload: null })}
          />
        )}
        {state.successMessage && (
          <MessageToast
            message={state.successMessage}
            type="success"
            onClose={() => dispatch({ type: 'SET_SUCCESS_MESSAGE', payload: null })}
          />
        )}
      </div>
    </MotionConfig>
  );
};

const App: React.FC = () => {
  return (
    <ErrorBoundary>
      <AppContent />
    </ErrorBoundary>
  );
};

export default App;
