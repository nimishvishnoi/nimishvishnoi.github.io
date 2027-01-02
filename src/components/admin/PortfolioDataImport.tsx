import { useEffect, useRef, useState } from 'react';
import {
  MAX_JSON_RESUME_BYTES,
  parseJsonResume,
  type ResumeImportResult,
} from '@/utils/jsonResumeImport';

type PreviewState =
  | { status: 'idle' | 'reading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; result: Extract<ResumeImportResult, { ok: true }> };

const errorMessages = {
  size: 'Choose a JSON file no larger than 256 KiB.',
  json: 'The file is not valid JSON.',
  schema:
    'This file does not match the supported career profile format. Include a name and use valid field types, dates and lengths.',
};

export function PortfolioDataImport() {
  const input = useRef<HTMLInputElement>(null);
  const version = useRef(0);
  const [state, setState] = useState<PreviewState>({ status: 'idle' });

  useEffect(
    () => () => {
      version.current += 1;
    },
    []
  );

  function clear() {
    version.current += 1;
    if (input.current) input.current.value = '';
    setState({ status: 'idle' });
  }

  async function reviewFile(file?: File) {
    const revision = ++version.current;
    if (!file) {
      setState({ status: 'idle' });
      return;
    }
    if (file.size > MAX_JSON_RESUME_BYTES) {
      setState({ status: 'error', message: errorMessages.size });
      return;
    }
    setState({ status: 'reading' });
    try {
      const source = await file.text();
      // An older read must not restore a cleared/replaced preview.
      if (revision !== version.current) return;
      const result = parseJsonResume(source);
      setState(
        result.ok
          ? { status: 'ready', result }
          : { status: 'error', message: errorMessages[result.reason] }
      );
    } catch {
      if (revision === version.current) {
        setState({ status: 'error', message: 'Could not read this file. Try again.' });
      }
    }
  }

  return (
    <section className="rounded-lg border border-gray-200 p-4 dark:border-slate-700">
      <h2 className="font-semibold text-gray-900 dark:text-white">Review a career profile file</h2>
      <p className="my-2 text-sm text-gray-600 dark:text-gray-300">
        Preview a supported JSON Resume file locally (up to 256 KiB). The preview stays in memory in
        this admin tab. Nothing is uploaded, saved, applied or published.
      </p>
      <label
        htmlFor="career-import-file"
        className="block text-sm font-medium text-gray-900 dark:text-white"
      >
        JSON Resume file
      </label>
      <input
        ref={input}
        id="career-import-file"
        type="file"
        accept=".json,application/json"
        onChange={(event) => void reviewFile(event.currentTarget.files?.[0])}
        className="my-2 block max-w-full text-sm text-gray-800 dark:text-gray-200"
      />
      {state.status !== 'idle' && (
        <button
          type="button"
          onClick={clear}
          className="rounded-lg border border-gray-400 px-3 py-1.5 text-sm text-gray-900 dark:text-white"
        >
          Clear preview
        </button>
      )}
      {state.status === 'reading' && (
        <p role="status" className="mt-2 text-sm">
          Reading file locally…
        </p>
      )}
      {state.status === 'error' && (
        <p role="alert" className="mt-2 text-sm text-red-700 dark:text-red-300">
          {state.message}
        </p>
      )}
      {state.status === 'ready' && (
        <div className="mt-4 space-y-2">
          <p role="status" className="text-sm font-semibold text-gray-900 dark:text-white">
            Validated candidate — not applied
          </p>
          <p className="text-sm text-gray-600 dark:text-gray-300">
            {state.result.candidate.work.length} work entries,{' '}
            {state.result.candidate.education.length} education entries,{' '}
            {state.result.candidate.skills.length} skills, {state.result.candidate.projects.length}{' '}
            projects.
          </p>
          <p className="text-sm text-gray-600 dark:text-gray-300">
            Only supported fields are shown. Contact details, addresses, credentials, unsupported
            sections and unapproved profile URLs are omitted as fields. Free text may still contain
            sensitive information; review it before sharing. Profile references are not verified.
          </p>
          {state.result.omittedProfiles > 0 && (
            <p className="text-sm text-gray-600 dark:text-gray-300">
              Omitted {state.result.omittedProfiles} unsupported profile reference(s).
            </p>
          )}
          <pre
            aria-label="Validated career candidate"
            tabIndex={0}
            className="max-h-96 overflow-auto whitespace-pre-wrap break-words rounded-lg bg-gray-50 p-3 text-xs text-gray-900 dark:bg-slate-800 dark:text-gray-100"
          >
            {JSON.stringify(state.result.candidate, null, 2)}
          </pre>
        </div>
      )}
    </section>
  );
}
