import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  FiArrowRight,
  FiCopy,
  FiCpu,
  FiDownload,
  FiMoon,
  FiSearch,
  FiSettings,
  FiSun,
  FiX,
} from 'react-icons/fi';
import { navigationLinks } from '@/constants/site';

interface CommandAction {
  id: string;
  label: string;
  group: string;
  keywords: string;
  icon: React.ReactNode;
  run: () => void;
}

interface CommandPaletteProps {
  darkMode: boolean;
  onToggleDarkMode: () => void;
  onOpenAssistant: () => void;
  onDownloadResume: () => void;
  onOpenAdmin: () => void;
  onCopyEmail: () => void;
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  darkMode,
  onToggleDarkMode,
  onOpenAssistant,
  onDownloadResume,
  onOpenAdmin,
  onCopyEmail,
}) => {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const handleShortcut = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setOpen((prev) => {
          if (!prev) {
            setQuery('');
            setActiveIndex(0);
          }
          return !prev;
        });
      }
    };
    const handleOpenEvent = () => {
      setQuery('');
      setActiveIndex(0);
      setOpen(true);
    };

    window.addEventListener('keydown', handleShortcut);
    window.addEventListener('portfolio:open-command-palette', handleOpenEvent);
    return () => {
      window.removeEventListener('keydown', handleShortcut);
      window.removeEventListener('portfolio:open-command-palette', handleOpenEvent);
    };
  }, []);

  useEffect(() => {
    if (open) {
      previousFocusRef.current = document.activeElement as HTMLElement | null;
      window.setTimeout(() => inputRef.current?.focus(), 0);
      return undefined;
    }
    previousFocusRef.current?.focus();
    return undefined;
  }, [open]);

  const actions = useMemo<CommandAction[]>(
    () => [
      ...navigationLinks.map((link) => ({
        id: `nav-${link.id}`,
        label: `Go to ${link.label}`,
        group: 'Navigation',
        keywords: `jump scroll section ${link.label.toLowerCase()}`,
        icon: <FiArrowRight aria-hidden="true" />,
        run: () => {
          document.querySelector(link.href)?.scrollIntoView({ behavior: 'smooth' });
        },
      })),
      {
        id: 'action-assistant',
        label: 'Ask AI Portfolio Guide',
        group: 'Actions',
        keywords: 'chat bot assistant help question',
        icon: <FiCpu aria-hidden="true" />,
        run: onOpenAssistant,
      },
      {
        id: 'action-resume',
        label: 'Download Résumé PDF',
        group: 'Actions',
        keywords: 'cv resume pdf download',
        icon: <FiDownload aria-hidden="true" />,
        run: onDownloadResume,
      },
      {
        id: 'action-copy-email',
        label: 'Copy Email Address',
        group: 'Actions',
        keywords: 'contact email copy clipboard',
        icon: <FiCopy aria-hidden="true" />,
        run: onCopyEmail,
      },
      {
        id: 'action-theme',
        label: darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode',
        group: 'Preferences',
        keywords: 'theme dark light appearance color',
        icon: darkMode ? <FiSun aria-hidden="true" /> : <FiMoon aria-hidden="true" />,
        run: onToggleDarkMode,
      },
      {
        id: 'action-admin',
        label: 'Open Admin Panel',
        group: 'Admin',
        keywords: 'admin dashboard settings cms login',
        icon: <FiSettings aria-hidden="true" />,
        run: onOpenAdmin,
      },
    ],
    [darkMode, onToggleDarkMode, onOpenAssistant, onDownloadResume, onOpenAdmin, onCopyEmail]
  );

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return actions;
    return actions.filter(
      (action) =>
        action.label.toLowerCase().includes(needle) ||
        action.group.toLowerCase().includes(needle) ||
        action.keywords.includes(needle)
    );
  }, [actions, query]);

  const execute = (action: CommandAction) => {
    setOpen(false);
    action.run();
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      setOpen(false);
    } else if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActiveIndex((prev) => (filtered.length ? (prev + 1) % filtered.length : 0));
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActiveIndex((prev) =>
        filtered.length ? (prev - 1 + filtered.length) % filtered.length : 0
      );
    } else if (event.key === 'Enter' && filtered[activeIndex]) {
      event.preventDefault();
      execute(filtered[activeIndex]);
    }
  };

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[70] flex items-start justify-center bg-slate-950/55 px-4 pt-[14vh] backdrop-blur-sm"
      onClick={() => setOpen(false)}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Command palette"
        onClick={(event) => event.stopPropagation()}
        onKeyDown={handleKeyDown}
        className="w-full max-w-lg overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900"
      >
        <div className="flex items-center gap-3 border-b border-slate-200 px-4 py-3 dark:border-slate-700">
          <FiSearch className="shrink-0 text-slate-400" aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setActiveIndex(0);
            }}
            placeholder="Search commands or jump to a section…"
            aria-label="Search commands"
            className="w-full bg-transparent text-sm text-slate-900 outline-none placeholder:text-slate-400 dark:text-white"
          />
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Close command palette"
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
          >
            <FiX aria-hidden="true" />
          </button>
        </div>

        <ul role="listbox" className="max-h-72 overflow-y-auto p-2">
          {filtered.length === 0 ? (
            <li className="px-3 py-6 text-center text-sm text-slate-500 dark:text-slate-400">
              No matching commands.
            </li>
          ) : (
            filtered.map((action, index) => (
              <li key={action.id} role="option" aria-selected={index === activeIndex}>
                <button
                  type="button"
                  onClick={() => execute(action)}
                  onMouseEnter={() => setActiveIndex(index)}
                  className={`flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left text-sm transition-colors ${
                    index === activeIndex
                      ? 'bg-primary-600/10 text-primary-700 dark:bg-primary-500/20 dark:text-primary-200'
                      : 'text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-800'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <span className="opacity-75">{action.icon}</span>
                    <span className="font-medium">{action.label}</span>
                  </span>
                  <span className="text-xs text-slate-400 dark:text-slate-500">{action.group}</span>
                </button>
              </li>
            ))
          )}
        </ul>

        <div className="flex items-center justify-between border-t border-slate-200 px-4 py-2 text-[11px] text-slate-500 dark:border-slate-700 dark:text-slate-400">
          <span>↑↓ Navigate · Enter to run</span>
          <span>Esc to close</span>
        </div>
      </div>
    </div>
  );
};
