import { render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import { ProfileDetails } from './ProfileDetails';

it('preserves the displayed phone number and provides dial and email links', () => {
  const contactInfo = { email: 'test@example.org', phone: '+1 (555) 010-1234', location: 'Test' };
  render(<ProfileDetails contactInfo={contactInfo} experiences={[]} className="" />);
  expect(screen.getByRole('link', { name: contactInfo.phone })).toHaveAttribute(
    'href',
    'tel:+15550101234'
  );
  expect(screen.getByRole('link', { name: contactInfo.email })).toHaveAttribute(
    'href',
    'mailto:test@example.org'
  );
  expect(screen.queryByText('Total Experience')).toBeNull();
});
