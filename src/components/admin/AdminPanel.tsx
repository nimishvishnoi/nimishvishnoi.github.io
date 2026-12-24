import { useState, useEffect, useRef, useCallback } from 'react';
import { useAppState } from '../../hooks/useAppState';
import { AdminDashboard } from './AdminDashboard';
import { ContentEditor } from './ContentEditor';
import { AdminAuth } from './AdminAuth';
import { SeedFirestore } from './SeedFirestore';
import { MessagesViewer } from './MessagesViewer';
import { TrustedUsers } from './TrustedUsers';
import { getAuth, signOut } from 'firebase/auth';
import { getFirebaseApp } from '../../services/firebase.firestore';
import { logAuditEvent } from '../../services/auditLog';

type AdminTab = 'dashboard' | 'messages' | 'content' | 'users' | 'settings';

/** Session timeout in minutes (30 minutes for security) */
const SESSION_TIMEOUT_MINUTES = 30;
/** Throttle activity timer resets to at most once every 10 seconds */
const ACTIVITY_THROTTLE_MS = 10_000;

/** Focusable element selector for focus-trap */
const FOCUSABLE =
  'a[href], button:not([disabled]), textarea, input, select, [tabindex]:not([tabindex="-1"])';

export function AdminPanel() {
  const { state, dispatch } = useAppState();
  const [activeTab, setActiveTab] = useState<AdminTab>('dashboard');
  const dialogRef = useRef<HTMLDivElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  const inactivityTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastActivityResetRef = useRef<number>(0);

  const closeAdminPanel = useCallback(() => {
    if (state.adminPanelOpen) {
      dispatch({ type: 'TOGGLE_ADMIN_PANEL' });
    }
  }, [state.adminPanelOpen, dispatch]);

  // Close on Escape key + focus trap
  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (!state.adminPanelOpen) return;

      if (e.key === 'Escape') {
        closeAdminPanel();
        return;
      }

      if (e.key === 'Tab' && dialogRef.current) {
        const focusable = Array.from(
          dialogRef.current.querySelectorAll<HTMLElement>(FOCUSABLE)
        ).filter((el) => !el.closest('[aria-hidden="true"]'));

        if (focusable.length === 0) return;

        const first = focusable[0];
        const last = focusable[focusable.length - 1];

        if (e.shiftKey) {
          if (document.activeElement === first) {
            e.preventDefault();
            last.focus();
          }
        } else {
          if (document.activeElement === last) {
            e.preventDefault();
            first.focus();
          }
        }
      }
    },
    [state.adminPanelOpen, closeAdminPanel]
  );

  useEffect(() => {
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  // Move focus into dialog when it opens; restore when it closes
  useEffect(() => {
    if (state.adminPanelOpen) {
      previousFocusRef.current = document.activeElement as HTMLElement | null;
      const id = setTimeout(() => {
        const first = dialogRef.current?.querySelector<HTMLElement>(FOCUSABLE);
        first?.focus();
      }, 50);
      return () => clearTimeout(id);
    }
    previousFocusRef.current?.focus();
    return undefined;
  }, [state.adminPanelOpen]);

  // Prevent body scroll while modal is open
  useEffect(() => {
    document.body.style.overflow = state.adminPanelOpen ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [state.adminPanelOpen]);

  // Session timeout: auto-logout after 30 minutes of inactivity (throttled)
  useEffect(() => {
    if (!state.isAdmin) {
      if (inactivityTimerRef.current) {
        clearTimeout(inactivityTimerRef.current);
        inactivityTimerRef.current = null;
      }
      return;
    }

    const scheduleLogout = () => {
      if (inactivityTimerRef.current) {
        clearTimeout(inactivityTimerRef.current);
      }
      lastActivityResetRef.current = Date.now();
      inactivityTimerRef.current = setTimeout(
        async () => {
          try {
            const auth = getAuth(getFirebaseApp());
            const currentUser = auth.currentUser;

            if (currentUser) {
              await logAuditEvent({
                userId: currentUser.uid,
                userEmail: currentUser.email || 'unknown',
                action: 'admin_session_timeout',
                resourceType: 'admin_session',
                resourceId: 'session_timeout',
                details: {
                  timeoutMinutes: SESSION_TIMEOUT_MINUTES,
                  reason: 'inactivity',
                },
              });
            }

            await signOut(auth);
            dispatch({ type: 'SET_ADMIN', payload: false });
            dispatch({
              type: 'SET_SUCCESS_MESSAGE',
              payload: `Session expired after ${SESSION_TIMEOUT_MINUTES} minutes of inactivity. Please log in again.`,
            });
          } catch (error) {
            if (import.meta.env.DEV) {
              console.error('Session timeout logout failed:', error);
            }
          }
        },
        SESSION_TIMEOUT_MINUTES * 60 * 1000
      );
    };

    const handleActivity = () => {
      if (Date.now() - lastActivityResetRef.current >= ACTIVITY_THROTTLE_MS) {
        scheduleLogout();
      }
    };

    window.addEventListener('mousemove', handleActivity, { passive: true });
    window.addEventListener('keydown', handleActivity);
    window.addEventListener('click', handleActivity);

    scheduleLogout();

    return () => {
      window.removeEventListener('mousemove', handleActivity);
      window.removeEventListener('keydown', handleActivity);
      window.removeEventListener('click', handleActivity);
      if (inactivityTimerRef.current) {
        clearTimeout(inactivityTimerRef.current);
      }
    };
  }, [state.isAdmin, dispatch]);

  if (!state.adminPanelOpen) {
    return null;
  }

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 z-50 bg-black/50"
        aria-hidden="true"
        onClick={closeAdminPanel}
      />

      {/* Dialog */}
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="admin-panel-title"
        className="fixed inset-0 z-[60] flex items-start justify-center overflow-y-auto px-4 py-8"
      >
        <div className="w-full max-w-4xl rounded-lg bg-white shadow-xl dark:bg-slate-800">
          {/* Header */}
          <div className="flex items-center justify-between border-b border-gray-200 p-6 dark:border-slate-700">
            <h1 id="admin-panel-title" className="text-2xl font-bold text-gray-900 dark:text-white">
              Admin Panel
            </h1>
            <button
              type="button"
              onClick={closeAdminPanel}
              aria-label="Close admin panel"
              className="rounded text-2xl leading-none text-gray-500 hover:text-gray-700 focus:outline-none focus:ring-2 focus:ring-teal-500 dark:hover:text-gray-300"
            >
              ✕
            </button>
          </div>

          {/* Auth Section */}
          {!state.isAdmin && (
            <div className="border-b border-gray-200 p-6 dark:border-slate-700">
              <h2 className="mb-4 text-lg font-semibold text-gray-900 dark:text-white">
                Admin Login
              </h2>
              <AdminAuth />
            </div>
          )}

          {/* Tabs */}
          {state.isAdmin && (
            <>
              <div
                className="flex overflow-x-auto border-b border-gray-200 dark:border-slate-700"
                role="tablist"
              >
                {(['dashboard', 'messages', 'content', 'users', 'settings'] as const).map((tab) => (
                  <button
                    type="button"
                    key={tab}
                    role="tab"
                    aria-selected={activeTab === tab}
                    aria-controls={`tabpanel-${tab}`}
                    id={`tab-${tab}`}
                    onClick={() => setActiveTab(tab)}
                    className={`flex-1 px-4 py-3 font-medium capitalize transition-colors focus:outline-none focus:ring-2 focus:ring-inset focus:ring-teal-500 ${
                      activeTab === tab
                        ? 'border-b-2 border-teal-600 bg-teal-50 text-teal-600 dark:bg-slate-700'
                        : 'text-gray-600 hover:text-gray-900 dark:text-gray-400 dark:hover:text-gray-200'
                    }`}
                  >
                    {tab.charAt(0).toUpperCase() + tab.slice(1)}
                  </button>
                ))}
              </div>

              <div
                id={`tabpanel-${activeTab}`}
                role="tabpanel"
                aria-labelledby={`tab-${activeTab}`}
                className="p-6"
              >
                {activeTab === 'dashboard' && <AdminDashboard />}
                {activeTab === 'messages' && <MessagesViewer />}
                {activeTab === 'content' && <ContentEditor />}
                {activeTab === 'users' && <TrustedUsers />}
                {activeTab === 'settings' && <SeedFirestore />}
              </div>
            </>
          )}
        </div>
      </div>
    </>
  );
}

export default AdminPanel;
