import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { ProjectsSection } from './ProjectsSection';
import analytics from '@services/analytics';

vi.mock('@services/analytics', () => ({
  default: { logProjectClick: vi.fn().mockResolvedValue(undefined) },
}));

vi.mock('@hooks/useContent', () => ({
  useContent: () => ({
    content: {
      projects: [
        {
          id: '1',
          title: 'Example app',
          year: 2024,
          category: 'app',
          description: 'App description',
          technologies: [],
          url: 'https://example.org',
        },
        {
          id: '2',
          title: 'Example web',
          year: 2023,
          category: 'web',
          description: 'Web description',
          technologies: [],
          url: 'javascript:void(0)',
        },
        {
          id: '3',
          title: 'Example card',
          year: 2022,
          category: 'card',
          description: 'Card description',
          technologies: [],
        },
      ],
    },
  }),
}));

afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

it('filters projects, labels card items as Other, limits links to HTTPS, and logs clicks', () => {
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      observe = vi.fn();
      unobserve = vi.fn();
      disconnect = vi.fn();
    }
  );
  render(<ProjectsSection />);
  const appLink = screen.getByRole('link', { name: 'View Example app' });
  expect(appLink).toHaveAttribute('href', 'https://example.org');
  expect(screen.queryByRole('link', { name: 'View Example web' })).toBeNull();

  fireEvent.click(appLink);
  expect(analytics.logProjectClick).toHaveBeenCalledWith('1', 'Example app');

  fireEvent.click(screen.getByRole('button', { name: 'Other' }));
  expect(screen.getByText('Example card')).toBeInTheDocument();
  expect(screen.queryByText('Example web')).toBeNull();

  fireEvent.click(screen.getByRole('button', { name: 'Web products' }));
  expect(screen.queryByText('Example app')).toBeNull();
  expect(screen.getByText('Example web')).toBeInTheDocument();

  fireEvent.click(screen.getByRole('button', { name: 'All work' }));
  expect(screen.getByText('Example app')).toBeInTheDocument();
});
