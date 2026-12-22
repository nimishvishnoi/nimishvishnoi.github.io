/**
 * Main App Component
 */
import React, { useEffect } from 'react';
import { motion, AnimatePresence, MotionConfig } from 'framer-motion';
import { HelmetProvider } from 'react-helmet-async';
import { Header, Navigation, MobileHeader, MobileNav, ScrollToTopButton } from '@components/layout';
import {
  AboutSection,
  SkillsSection,
  ResumeSection,
  ProjectsSection,
  ContactSection,
} from '@components/sections';
import { useScrollSpy, useMobileNav, useDarkMode } from '@hooks';
import { useAppState } from '@hooks/useAppState';
import { sectionIds } from '@/constants/site';
import { ErrorBoundary } from '@components/ErrorBoundary';
import { AdminPanel } from '@components/admin/AdminPanel';
import { MessageToast } from '@components/ui/MessageToast';
import { updateSEOMetadata, seoDefaults } from '@/utils/seo';
import analytics from '@services/analytics';
import { useTranslation } from 'react-i18next';
import { PersonalAssistant } from './components/PersonalAssistant';

const AppContent: React.FC = () => {
  const { activeSection } = useScrollSpy(sectionIds);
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

  // The portfolio is a single page. Keep search and share metadata stable.
  useEffect(() => {
    updateSEOMetadata(seoDefaults);
  }, []);

  // Retain section-level analytics independently of the document metadata.
  useEffect(() => {
    analytics.logPageView(activeSection || 'home');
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
        <main className="site-main pt-16 text-gray-900 smooth-transition dark:text-white lg:pt-0">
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
                </nav>
              </div>
              <div className="site-footer-bottom mt-7 flex flex-col gap-2 border-t pt-4 text-xs sm:flex-row sm:items-center sm:justify-between">
                <p>© {currentYear} Nimish Vishnoi. Built with React and TypeScript.</p>
                <a href="#top">Back to top ↑</a>
              </div>
            </div>
          </motion.footer>
        </main>

        {/* Scroll to Top Button */}
        <ScrollToTopButton />

        {/* Personal AI Portfolio Assistant */}
        <PersonalAssistant />

        {/* Admin Panel */}
        <AdminPanel />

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
      <HelmetProvider>
        <AppContent />
      </HelmetProvider>
    </ErrorBoundary>
  );
};

export default App;
