import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PersonalAssistant } from './PersonalAssistant';
import analytics from '@services/analytics';

vi.mock('@services/analytics', () => ({
  default: { logAssistantQuestion: vi.fn().mockResolvedValue(undefined) },
}));

describe('PersonalAssistant', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('renders assistant Markdown and submits with Enter', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ answer: '## Skills\n\n- **React** and `.NET`' }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        })
      )
    );

    render(<PersonalAssistant />);
    fireEvent.click(screen.getByRole('button', { name: /open portfolio assistant/i }));
    const input = screen.getByRole('textbox', { name: /ask the portfolio assistant/i });

    fireEvent.change(input, { target: { value: 'What skills does Nimish have?' } });
    fireEvent.keyDown(input, { key: 'Enter' });

    expect(await screen.findByRole('heading', { name: 'Skills' })).toBeInTheDocument();
    expect(screen.getByText('React')).toBeInTheDocument();
    expect(screen.getByText('.NET')).toBeInTheDocument();
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(analytics.logAssistantQuestion).toHaveBeenCalledWith(
      'out_of_scope',
      'answered',
      expect.any(Number)
    );
  });

  it('keeps a newline when Shift+Enter is pressed', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ answer: 'Received' }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        })
      )
    );

    render(<PersonalAssistant />);
    fireEvent.click(screen.getByRole('button', { name: /open portfolio assistant/i }));
    const input = screen.getByRole('textbox', { name: /ask the portfolio assistant/i });

    fireEvent.change(input, { target: { value: 'Line one' } });
    fireEvent.keyDown(input, { key: 'Enter', shiftKey: true });

    expect(input).toHaveValue('Line one');
    expect(fetch).not.toHaveBeenCalled();
  });

  it('closes with Escape', async () => {
    render(<PersonalAssistant />);
    fireEvent.click(screen.getByRole('button', { name: /open portfolio assistant/i }));

    fireEvent.keyDown(window, { key: 'Escape' });

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /open portfolio assistant/i })).toBeInTheDocument();
    });
  });

  it('starts a new in-memory session after a page refresh', () => {
    sessionStorage.setItem('portfolio-assistant-question-count', '12');
    vi.stubGlobal('fetch', vi.fn());

    render(<PersonalAssistant />);
    fireEvent.click(screen.getByRole('button', { name: /open portfolio assistant/i }));

    expect(
      screen.getByRole('textbox', { name: /ask the portfolio assistant/i })
    ).not.toBeDisabled();
    expect(screen.getByText(/12 questions remaining/i)).toBeInTheDocument();
    expect(fetch).not.toHaveBeenCalled();
  });

  it('sends recent conversation history on follow-up questions and clears chat', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ answer: 'First answer', category: 'skills' }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        })
      )
      .mockResolvedValueOnce(
        new Response(JSON.stringify({ answer: 'Follow-up answer', category: 'skills' }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        })
      );
    vi.stubGlobal('fetch', fetchMock);

    render(<PersonalAssistant />);
    fireEvent.click(screen.getByRole('button', { name: /open portfolio assistant/i }));
    const input = screen.getByRole('textbox', { name: /ask the portfolio assistant/i });

    fireEvent.change(input, { target: { value: 'First question' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(await screen.findByText('First answer')).toBeInTheDocument();

    fireEvent.change(input, { target: { value: 'Tell me more' } });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(await screen.findByText('Follow-up answer')).toBeInTheDocument();

    const secondBody = JSON.parse(fetchMock.mock.calls[1][1].body as string) as {
      query: string;
      history: Array<{ role: string; content: string }>;
    };
    expect(secondBody.history).toEqual([
      { role: 'user', content: 'First question' },
      { role: 'assistant', content: 'First answer' },
    ]);

    fireEvent.click(screen.getByRole('button', { name: /clear conversation/i }));
    expect(screen.queryByText('First answer')).toBeNull();
  });
});
