import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { ProjectsSection } from './ProjectsSection';

vi.mock('@hooks/useContent', () => ({
  useContent: () => ({
    content: {
      projects: [
        {
          id: '1',
          title: 'Example app',
          category: 'app',
          technologies: [],
          url: 'https://example.org',
        },
        {
          id: '2',
          title: 'Example web',
          category: 'web',
          technologies: [],
          url: 'javascript:void(0)',
        },
      ],
    },
  }),
}));

afterEach(() => vi.unstubAllGlobals());

it('filters projects, restores the list and limits external links to HTTPS', () => {
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      observe = vi.fn();
      unobserve = vi.fn();
      disconnect = vi.fn();
    }
  );
  render(<ProjectsSection />);
  expect(screen.getByRole('link', { name: 'View Example app' })).toHaveAttribute(
    'href',
    'https://example.org'
  );
  expect(screen.queryByRole('link', { name: 'View Example web' })).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'Web products' }));
  expect(screen.queryByText('Example app')).toBeNull();
  expect(screen.getByText('Example web')).toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'All work' }));
  expect(screen.getByText('Example app')).toBeInTheDocument();
});
