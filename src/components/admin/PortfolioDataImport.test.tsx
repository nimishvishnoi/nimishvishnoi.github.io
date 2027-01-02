import { act, fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { MAX_JSON_RESUME_BYTES } from '@/utils/jsonResumeImport';
import { PortfolioDataImport } from './PortfolioDataImport';

function localFile(source: string, read?: () => Promise<string>) {
  const file = new File([source], 'resume.json', { type: 'application/json' });
  Object.defineProperty(file, 'text', { value: read ?? vi.fn().mockResolvedValue(source) });
  return file;
}

function select(file: File) {
  fireEvent.change(screen.getByLabelText('JSON Resume file'), { target: { files: [file] } });
}

describe('Admin local import review', () => {
  it('previews only normalized candidate data as plain text and never calls storage or network', async () => {
    const fetch = vi.fn();
    vi.stubGlobal('fetch', fetch);
    vi.clearAllMocks();
    try {
      const { container } = render(<PortfolioDataImport />);
      select(
        localFile(
          JSON.stringify({
            basics: {
              name: 'Synthetic profile',
              email: 'private@example.invalid',
              summary: '<img src="https://private.invalid/oops" onerror="alert(1)">',
            },
            work: [{ name: 'Company' }],
            privateData: 'secret-credential',
          })
        )
      );
      const preview = await screen.findByLabelText('Validated career candidate');
      expect(preview).toHaveTextContent('Synthetic profile');
      expect(preview).not.toHaveTextContent('private@example.invalid');
      expect(preview).not.toHaveTextContent('secret-credential');
      expect(preview).toHaveTextContent('<img');
      expect(container.querySelector('img')).toBeNull();
      expect(container.querySelector('a')).toBeNull();
      expect(fetch).not.toHaveBeenCalled();
      expect(window.localStorage.setItem).not.toHaveBeenCalled();
      expect(screen.getByText('Validated candidate — not applied')).toBeInTheDocument();
      expect(screen.queryByRole('button', { name: /publish|apply|save/i })).toBeNull();
      fireEvent.click(screen.getByRole('button', { name: 'Clear preview' }));
      expect(screen.queryByLabelText('Validated career candidate')).toBeNull();
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('rejects oversized files before reading and replaces previous candidates with generic error', async () => {
    render(<PortfolioDataImport />);
    select(localFile('{"basics":{"name":"Original"}}'));
    await screen.findByLabelText('Validated career candidate');
    const read = vi.fn().mockResolvedValue('{}');
    select(localFile('x'.repeat(MAX_JSON_RESUME_BYTES + 1), read));
    expect(read).not.toHaveBeenCalled();
    expect(screen.getByRole('alert')).toHaveTextContent('256 KiB');
    expect(screen.queryByLabelText('Validated career candidate')).toBeNull();
    select(localFile('{"basics":{"name":42,"email":"secret"}}'));
    expect(await screen.findByRole('alert')).toHaveTextContent('supported career profile format');
    expect(screen.getByRole('alert')).not.toHaveTextContent('secret');
  });

  it('does not restore stale data after clearing or replacing an in-flight read', async () => {
    render(<PortfolioDataImport />);
    let resolve!: (value: string) => void;
    select(
      localFile(
        '',
        () =>
          new Promise<string>((done) => {
            resolve = done;
          })
      )
    );
    expect(screen.getByRole('status')).toHaveTextContent('Reading file locally');
    fireEvent.click(screen.getByRole('button', { name: 'Clear preview' }));
    select(localFile('{"basics":{"name":"Replacement"}}'));
    expect(await screen.findByLabelText('Validated career candidate')).toHaveTextContent(
      'Replacement'
    );
    await act(async () => resolve('{"basics":{"name":"Stale"}}'));
    expect(screen.getByLabelText('Validated career candidate')).toHaveTextContent('Replacement');
    expect(screen.getByLabelText('Validated career candidate')).not.toHaveTextContent('Stale');
  });
});
