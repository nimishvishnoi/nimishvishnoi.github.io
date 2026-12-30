import { useState } from 'react';
import { useContent } from '@hooks/useContent';
import { downloadJsonResume } from '@/utils/jsonResume';

export function PortfolioDataExport() {
  const { content, isLoading, error } = useContent();
  const [exportError, setExportError] = useState('');

  function exportProfile() {
    try {
      downloadJsonResume(content);
      setExportError('');
    } catch {
      setExportError('Could not create the file. Please try again.');
    }
  }

  return (
    <section className="rounded-lg border border-gray-200 p-4 dark:border-slate-700">
      <h2 className="font-semibold text-gray-900 dark:text-white">Portable career profile</h2>
      <p className="my-2 text-sm text-gray-600 dark:text-gray-300">
        Download the current public career content in JSON Resume format. Email, phone, personal
        social links, admin metadata, and private messages are not exported. Nothing is uploaded.
      </p>
      {error && (
        <p role="status" className="text-sm">
          Using available cached or offline content.
        </p>
      )}
      <button
        type="button"
        onClick={exportProfile}
        disabled={isLoading}
        className="rounded-lg bg-teal-600 px-4 py-2 text-white hover:bg-teal-700 disabled:opacity-50"
      >
        {isLoading ? 'Loading career content…' : 'Download resume.json'}
      </button>
      {exportError && (
        <p role="alert" className="mt-2 text-sm text-red-600">
          {exportError}
        </p>
      )}
    </section>
  );
}
