import React, {
  FormEvent,
  KeyboardEvent as ReactKeyboardEvent,
  ReactNode,
  useEffect,
  useRef,
  useState,
} from 'react';
import {
  FiCheck,
  FiCopy,
  FiCpu,
  FiMessageCircle,
  FiSend,
  FiTrash2,
  FiUser,
  FiX,
} from 'react-icons/fi';
import analytics from '@services/analytics';

const ASSISTANT_API_URL =
  import.meta.env.VITE_ASSISTANT_API_URL ||
  'https://nimish-portfolio-assistant.nnimish75.workers.dev';
const MAX_QUERY_LENGTH = 1000;
const MAX_MESSAGES = 40;
const MAX_HISTORY_MESSAGES = 4;
const MAX_HISTORY_CONTENT_LENGTH = 400;
const MAX_SESSION_QUESTIONS = 12;
const FOCUSABLE =
  'a[href], button:not([disabled]), textarea, input, select, [tabindex]:not([tabindex="-1"])';
const starterQuestions = [
  'What is Nimish’s current role?',
  'Which projects has he worked on?',
  'What technologies does he use?',
  'How can I contact him?',
];

interface ChatMessage {
  id: number;
  role: 'assistant' | 'user';
  content: string;
}

interface AssistantResponse {
  answer?: unknown;
  category?: unknown;
  error?: unknown;
}

type MarkdownBlock =
  | { type: 'heading'; content: string }
  | { type: 'paragraph'; content: string }
  | { type: 'list'; content: string[] };

const initialMessage: ChatMessage = {
  id: 0,
  role: 'assistant',
  content: 'Hi! I can answer questions about Nimish’s experience, projects, and technical skills.',
};

function renderInlineMarkdown(content: string): ReactNode[] {
  return content
    .split(/(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\(https?:\/\/[^)\s]+\))/g)
    .map((part, index) => {
      if (part.startsWith('**') && part.endsWith('**')) {
        return <strong key={`${part}-${index}`}>{part.slice(2, -2)}</strong>;
      }
      if (part.startsWith('`') && part.endsWith('`')) {
        return (
          <code key={`${part}-${index}`} className="rounded bg-black/10 px-1 dark:bg-white/10">
            {part.slice(1, -1)}
          </code>
        );
      }
      const link = part.match(/^\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)$/u);
      if (link) {
        return (
          <a
            key={`${part}-${index}`}
            href={link[2]}
            target="_blank"
            rel="noreferrer"
            className="underline"
          >
            {link[1]}
          </a>
        );
      }
      return <React.Fragment key={`${part}-${index}`}>{part}</React.Fragment>;
    });
}

function parseMarkdown(content: string): MarkdownBlock[] {
  const blocks: MarkdownBlock[] = [];
  let paragraph: string[] = [];
  let list: string[] = [];

  const flush = () => {
    if (paragraph.length > 0) {
      blocks.push({ type: 'paragraph', content: paragraph.join(' ') });
      paragraph = [];
    }
    if (list.length > 0) {
      blocks.push({ type: 'list', content: list });
      list = [];
    }
  };

  content.split(/\r?\n/u).forEach((line) => {
    const trimmedLine = line.trim();
    const heading = trimmedLine.match(/^#{1,3}\s+(.+)$/u);
    const listItem = trimmedLine.match(/^[-*]\s+(.+)$/u);

    if (!trimmedLine) {
      flush();
    } else if (heading) {
      flush();
      blocks.push({ type: 'heading', content: heading[1] });
    } else if (listItem) {
      if (paragraph.length > 0) flush();
      list.push(listItem[1]);
    } else {
      if (list.length > 0) flush();
      paragraph.push(trimmedLine);
    }
  });
  flush();
  return blocks;
}

const AssistantMarkdown: React.FC<{ content: string }> = ({ content }) => (
  <div className="space-y-2">
    {parseMarkdown(content).map((block, index) => {
      if (block.type === 'heading') {
        return (
          <h3
            key={`${block.type}-${index}`}
            className="font-semibold text-gray-900 dark:text-white"
          >
            {renderInlineMarkdown(block.content)}
          </h3>
        );
      }
      if (block.type === 'list') {
        return (
          <ul key={`${block.type}-${index}`} className="list-disc space-y-1 pl-4">
            {block.content.map((item, itemIndex) => (
              <li key={`${item}-${itemIndex}`}>{renderInlineMarkdown(item)}</li>
            ))}
          </ul>
        );
      }
      return <p key={`${block.type}-${index}`}>{renderInlineMarkdown(block.content)}</p>;
    })}
  </div>
);

export const PersonalAssistant: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([initialMessage]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sessionQuestionCount, setSessionQuestionCount] = useState(0);
  const [copiedId, setCopiedId] = useState<number | null>(null);
  const messageIdRef = useRef(1);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const dialogRef = useRef<HTMLElement>(null);
  const launchButtonRef = useRef<HTMLButtonElement>(null);
  const wasOpenRef = useRef(false);

  useEffect(() => {
    const messagesEnd = messagesEndRef.current;
    if (messagesEnd && typeof messagesEnd.scrollIntoView === 'function') {
      messagesEnd.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isLoading]);

  useEffect(() => {
    if (isOpen) {
      wasOpenRef.current = true;
      inputRef.current?.focus();
    } else if (wasOpenRef.current) {
      wasOpenRef.current = false;
      launchButtonRef.current?.focus();
    }
  }, [isOpen]);

  useEffect(() => {
    const openAssistant = () => setIsOpen(true);
    window.addEventListener('portfolio:open-assistant', openAssistant);
    return () => window.removeEventListener('portfolio:open-assistant', openAssistant);
  }, []);

  useEffect(() => {
    if (!isOpen) return undefined;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
        return;
      }
      if (event.key === 'Tab' && dialogRef.current) {
        const focusable = Array.from(dialogRef.current.querySelectorAll<HTMLElement>(FOCUSABLE));
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  const appendMessage = (message: Omit<ChatMessage, 'id'>) => {
    setMessages((currentMessages) =>
      [...currentMessages, { ...message, id: messageIdRef.current++ }].slice(-MAX_MESSAGES)
    );
  };

  const clearConversation = () => {
    setMessages([initialMessage]);
    setError(null);
    setCopiedId(null);
    inputRef.current?.focus();
  };

  const copyMessage = async (id: number, content: string) => {
    try {
      await navigator.clipboard.writeText(content);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId((current) => (current === id ? null : current)), 2000);
    } catch {
      setError('Could not copy answer to clipboard.');
    }
  };

  const submitQuery = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmedQuery = query.trim();
    if (!trimmedQuery || isLoading) return;
    if (sessionQuestionCount >= MAX_SESSION_QUESTIONS) {
      setError(
        'This chat session has reached its question limit. Please continue exploring the portfolio.'
      );
      return;
    }

    const history = messages
      .filter((message) => message.id !== 0)
      .slice(-MAX_HISTORY_MESSAGES)
      .map((message) => ({
        role: message.role,
        content: message.content.slice(0, MAX_HISTORY_CONTENT_LENGTH),
      }));

    setError(null);
    setQuery('');
    appendMessage({ role: 'user', content: trimmedQuery });
    setSessionQuestionCount((count) => count + 1);
    setIsLoading(true);
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 15_000);

    try {
      const response = await fetch(ASSISTANT_API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(
          history.length > 0 ? { query: trimmedQuery, history } : { query: trimmedQuery }
        ),
        signal: controller.signal,
      });
      const payload = (await response.json()) as AssistantResponse;

      const answer = payload.answer;
      if (!response.ok || typeof answer !== 'string') {
        void analytics.logAssistantQuestion(
          typeof payload.category === 'string' ? payload.category : 'out_of_scope',
          response.status === 429 ? 'rate_limited' : 'error'
        );
        throw new Error(
          typeof payload.error === 'string'
            ? payload.error
            : 'The assistant could not answer right now.'
        );
      }

      appendMessage({ role: 'assistant', content: answer });
      void analytics.logAssistantQuestion(
        typeof payload.category === 'string' ? payload.category : 'out_of_scope',
        'answered',
        answer.length
      );
    } catch (requestError) {
      if (requestError instanceof DOMException && requestError.name === 'AbortError') {
        void analytics.logAssistantQuestion('out_of_scope', 'error');
        setError('The assistant took too long to respond. Please try again.');
        return;
      }
      const message =
        requestError instanceof Error
          ? requestError.message
          : 'The assistant is temporarily unavailable.';
      setError(message);
    } finally {
      window.clearTimeout(timeout);
      setIsLoading(false);
    }
  };

  const handleInputKeyDown = (event: ReactKeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      event.currentTarget.form?.requestSubmit();
    }
  };

  return (
    <div className="fixed bottom-5 right-5 z-50 sm:bottom-6 sm:right-6">
      {isOpen && (
        <section
          ref={dialogRef}
          role="dialog"
          aria-modal="false"
          aria-label="Personal AI portfolio assistant"
          className="assistant-panel mb-4 flex h-[min(39rem,calc(100vh-7rem))] w-[min(25rem,calc(100vw-2rem))] max-w-[calc(100vw-2rem)] flex-col overflow-hidden rounded-[1.35rem]"
        >
          <header className="assistant-panel-header flex items-center justify-between px-4 py-4 text-white">
            <div className="flex items-center gap-2">
              <span className="assistant-brand-icon" aria-hidden="true">
                <FiCpu />
              </span>
              <div>
                <p className="assistant-overline">AI / Portfolio guide</p>
                <h2 className="text-sm font-semibold">Ask about Nimish’s work</h2>
              </div>
            </div>
            <div className="flex items-center gap-1">
              {messages.length > 1 && (
                <button
                  type="button"
                  onClick={clearConversation}
                  aria-label="Clear conversation"
                  title="Clear conversation"
                  className="assistant-close rounded-lg p-2"
                >
                  <FiTrash2 aria-hidden="true" />
                </button>
              )}
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="Close portfolio assistant"
                className="assistant-close rounded-lg p-2"
              >
                <FiX aria-hidden="true" />
              </button>
            </div>
          </header>

          <div
            role="log"
            aria-live="polite"
            className="assistant-message-list flex-1 space-y-3 overflow-y-auto p-4"
          >
            {messages.map((message) => (
              <div
                key={message.id}
                className={`flex items-start gap-2 ${
                  message.role === 'user' ? 'flex-row-reverse' : ''
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`assistant-avatar mt-1 rounded-xl p-2 ${message.role === 'user' ? 'assistant-avatar--user' : ''}`}
                >
                  {message.role === 'user' ? <FiUser /> : <FiCpu />}
                </span>
                <div
                  className={`assistant-message max-w-[88%] whitespace-pre-wrap rounded-2xl px-3 py-2.5 text-sm ${
                    message.role === 'user'
                      ? 'assistant-message--user text-white'
                      : 'assistant-message--answer text-slate-800 dark:text-slate-100'
                  }`}
                >
                  {message.role === 'assistant' ? (
                    <>
                      <AssistantMarkdown content={message.content} />
                      {message.id !== 0 && (
                        <button
                          type="button"
                          onClick={() => void copyMessage(message.id, message.content)}
                          aria-label={copiedId === message.id ? 'Answer copied' : 'Copy answer'}
                          className="mt-2 inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] text-slate-500 transition-colors hover:bg-black/5 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-white/10 dark:hover:text-white"
                        >
                          {copiedId === message.id ? (
                            <>
                              <FiCheck aria-hidden="true" /> Copied
                            </>
                          ) : (
                            <>
                              <FiCopy aria-hidden="true" /> Copy
                            </>
                          )}
                        </button>
                      )}
                    </>
                  ) : (
                    message.content
                  )}
                </div>
              </div>
            ))}

            {messages.length === 1 && !query && (
              <div className="assistant-starters">
                <p>Try asking</p>
                {starterQuestions.map((question) => (
                  <button
                    key={question}
                    type="button"
                    onClick={() => {
                      setQuery(question);
                      inputRef.current?.focus();
                    }}
                  >
                    {question}
                  </button>
                ))}
              </div>
            )}

            {isLoading && (
              <p className="assistant-thinking text-sm">Thinking through the portfolio context…</p>
            )}
            {error && (
              <p role="alert" className="text-sm text-red-600 dark:text-red-400">
                {error}
              </p>
            )}
            <div ref={messagesEndRef} />
          </div>

          <form onSubmit={submitQuery} className="assistant-composer border-t p-3">
            <label htmlFor="assistant-query" className="sr-only">
              Ask the portfolio assistant
            </label>
            <div className="flex items-end gap-2">
              <textarea
                ref={inputRef}
                id="assistant-query"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                onKeyDown={handleInputKeyDown}
                maxLength={MAX_QUERY_LENGTH}
                rows={1}
                placeholder="Ask about experience, projects…"
                disabled={isLoading || sessionQuestionCount >= MAX_SESSION_QUESTIONS}
                className="assistant-input max-h-24 min-h-11 flex-1 resize-none rounded-xl border px-3 py-2.5 text-sm outline-none disabled:opacity-60"
              />
              <button
                type="submit"
                disabled={
                  !query.trim() || isLoading || sessionQuestionCount >= MAX_SESSION_QUESTIONS
                }
                aria-label="Send question"
                className="assistant-send rounded-xl p-3 text-white disabled:cursor-not-allowed disabled:opacity-50"
              >
                <FiSend aria-hidden="true" />
              </button>
            </div>
            <p className="mt-2 text-[11px] text-slate-500 dark:text-slate-400">
              Grounded in portfolio information · Enter to send
            </p>
            <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
              {sessionQuestionCount >= MAX_SESSION_QUESTIONS
                ? 'Session question limit reached.'
                : `${MAX_SESSION_QUESTIONS - sessionQuestionCount} questions remaining in this session.`}
            </p>
          </form>
        </section>
      )}

      <button
        ref={launchButtonRef}
        type="button"
        onClick={() => setIsOpen((open) => !open)}
        aria-expanded={isOpen}
        aria-label={isOpen ? 'Close portfolio assistant' : 'Open portfolio assistant'}
        className="assistant-launch ml-auto flex h-14 w-14 items-center justify-center rounded-2xl text-white"
      >
        {isOpen ? (
          <FiX size={24} aria-hidden="true" />
        ) : (
          <FiMessageCircle size={24} aria-hidden="true" />
        )}
      </button>
    </div>
  );
};
