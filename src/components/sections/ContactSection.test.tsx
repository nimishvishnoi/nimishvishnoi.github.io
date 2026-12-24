import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AppStateProvider } from '@hooks/useAppState';
import { ContactSection } from './ContactSection';

vi.mock('@hooks/useContent', () => ({
  useContent: () => ({
    content: {
      contactInfo: {
        email: 'test@example.com',
        phone: '+91 829-971-8692',
        location: 'Noida, India',
      },
      socialLinks: [
        { id: '1', platform: 'GitHub', url: 'https://github.com/test', icon: 'FaGithub' },
      ],
    },
  }),
}));

vi.mock('@services/firebase', () => ({
  isFirebaseEnabled: false,
  validateContactForm: vi.fn(),
  submitContactForm: vi.fn(),
  checkRateLimit: vi.fn(() => true),
  recordContactFormSubmission: vi.fn(),
}));

vi.mock('@services/recaptcha', () => ({
  isRecaptchaEnabled: () => false,
  loadRecaptchaScript: vi.fn().mockResolvedValue(false),
  executeRecaptcha: vi.fn().mockResolvedValue(''),
}));

vi.mock('@services/analytics', () => ({
  default: { logFormSubmission: vi.fn().mockResolvedValue(undefined) },
}));

afterEach(() => vi.unstubAllGlobals());

describe('ContactSection', () => {
  it('sanitizes tel links, shows character counters, and offers mailto fallback when Firebase is disabled', () => {
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        observe = vi.fn();
        unobserve = vi.fn();
        disconnect = vi.fn();
      }
    );

    render(
      <AppStateProvider>
        <ContactSection />
      </AppStateProvider>
    );

    expect(screen.getByRole('link', { name: '+91 829-971-8692' })).toHaveAttribute(
      'href',
      'tel:+918299718692'
    );
    expect(screen.getByText(/temporarily unavailable/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /send message/i })).toBeDisabled();
    expect(screen.getByText('0/150')).toBeInTheDocument();
    expect(screen.getByText('0/2000')).toBeInTheDocument();
  });
});
