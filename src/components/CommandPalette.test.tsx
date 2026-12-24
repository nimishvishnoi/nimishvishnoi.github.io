import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { CommandPalette } from './CommandPalette';

describe('CommandPalette', () => {
  it('opens with Ctrl+K, filters commands, runs an action, and closes', () => {
    const onOpenAssistant = vi.fn();
    const onToggleDarkMode = vi.fn();

    render(
      <CommandPalette
        darkMode={false}
        onToggleDarkMode={onToggleDarkMode}
        onOpenAssistant={onOpenAssistant}
        onDownloadResume={vi.fn()}
        onOpenAdmin={vi.fn()}
        onCopyEmail={vi.fn()}
      />
    );

    expect(screen.queryByRole('dialog', { name: /command palette/i })).toBeNull();

    fireEvent.keyDown(window, { key: 'k', ctrlKey: true });
    expect(screen.getByRole('dialog', { name: /command palette/i })).toBeInTheDocument();

    const search = screen.getByRole('textbox', { name: /search commands/i });
    fireEvent.change(search, { target: { value: 'assistant' } });
    fireEvent.keyDown(search, { key: 'Enter' });

    expect(onOpenAssistant).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('dialog', { name: /command palette/i })).toBeNull();
  });

  it('closes with Escape', () => {
    render(
      <CommandPalette
        darkMode={false}
        onToggleDarkMode={vi.fn()}
        onOpenAssistant={vi.fn()}
        onDownloadResume={vi.fn()}
        onOpenAdmin={vi.fn()}
        onCopyEmail={vi.fn()}
      />
    );

    fireEvent.keyDown(window, { key: 'k', metaKey: true });
    const dialog = screen.getByRole('dialog', { name: /command palette/i });
    fireEvent.keyDown(dialog, { key: 'Escape' });

    expect(screen.queryByRole('dialog', { name: /command palette/i })).toBeNull();
  });
});
