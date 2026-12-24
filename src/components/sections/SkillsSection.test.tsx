import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { SkillsSection } from './SkillsSection';

vi.mock('@hooks/useContent', () => ({
  useContent: () => ({
    content: {
      skillCategories: { frontend: 'Frontend', backend: 'Backend' },
      skills: [
        { id: '1', name: 'React', category: 'frontend', proficiency: 'expert' },
        { id: '2', name: 'C#', category: 'backend', proficiency: 'expert' },
      ],
    },
  }),
}));

afterEach(() => vi.unstubAllGlobals());

it('filters skills by search query, shows empty state, and clears search', () => {
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      observe = vi.fn();
      unobserve = vi.fn();
      disconnect = vi.fn();
    }
  );

  render(<SkillsSection />);
  const search = screen.getByRole('searchbox', { name: /search skills/i });

  expect(screen.getByText('React')).toBeInTheDocument();
  expect(screen.getByText('C#')).toBeInTheDocument();

  fireEvent.change(search, { target: { value: 'react' } });
  expect(screen.getByText('React')).toBeInTheDocument();
  expect(screen.queryByText('C#')).toBeNull();

  fireEvent.change(search, { target: { value: 'rust' } });
  expect(screen.getByText(/No skills match/i)).toBeInTheDocument();

  fireEvent.click(screen.getByRole('button', { name: /clear skill search/i }));
  expect(screen.getByText('C#')).toBeInTheDocument();
});
