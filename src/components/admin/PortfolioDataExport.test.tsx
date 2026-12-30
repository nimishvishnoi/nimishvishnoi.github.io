import { render, screen, fireEvent } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PortfolioDataExport } from './PortfolioDataExport';

const mocks = vi.hoisted(() => ({
  state: {
    content: { summary: { name: 'Public Profile' } },
    isLoading: false,
    error: null as string | null,
  },
  download: vi.fn(),
}));
vi.mock('@hooks/useContent', () => ({ useContent: () => mocks.state }));
vi.mock('@/utils/jsonResume', () => ({ downloadJsonResume: mocks.download }));

describe('Admin portable profile action', () => {
  beforeEach(() => {
    mocks.download.mockReset();
    mocks.state.isLoading = false;
    mocks.state.error = null;
  });
  it('downloads only on explicit user click', () => {
    render(<PortfolioDataExport />);
    expect(mocks.download).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Download resume.json' }));
    expect(mocks.download).toHaveBeenCalledOnce();
    expect(mocks.download).toHaveBeenCalledWith(mocks.state.content);
  });
  it('waits for current public content', () => {
    mocks.state.isLoading = true;
    render(<PortfolioDataExport />);
    expect(screen.getByRole('button')).toBeDisabled();
    expect(mocks.download).not.toHaveBeenCalled();
  });
  it('reports export failures without uploading anything', () => {
    mocks.download.mockImplementation(() => {
      throw new Error('Download failed');
    });
    render(<PortfolioDataExport />);
    fireEvent.click(screen.getByRole('button', { name: 'Download resume.json' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Could not create the file');
  });
});
