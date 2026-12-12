import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { demoAdmin, demoUser, fakeAuth, renderWithProviders } from '../test/renderWithProviders';
import { Navbar } from './Navbar';

describe('Navbar', () => {
  it('shows the user name and the regular links', () => {
    renderWithProviders(<Navbar />, { auth: fakeAuth({ user: demoUser }) });

    expect(screen.getByText('Asha Patel')).toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: /events/i })[0]).toHaveAttribute('href', '/');
    expect(screen.getAllByRole('link', { name: /my bookings/i })[0]).toHaveAttribute('href', '/bookings');
    expect(screen.queryByRole('link', { name: /manage events/i })).not.toBeInTheDocument();
  });

  it('shows the admin link and badge only to admins', () => {
    renderWithProviders(<Navbar />, { auth: fakeAuth({ user: demoAdmin }) });

    expect(screen.getAllByRole('link', { name: /manage events/i })[0]).toHaveAttribute('href', '/admin');
    expect(screen.getByText('Admin', { selector: 'span' })).toBeInTheDocument();
  });

  it('logs out and returns to the login page', async () => {
    const auth = fakeAuth({ user: demoUser });
    renderWithProviders(<Navbar />, { auth });

    await userEvent.click(screen.getByRole('button', { name: /log out/i }));

    expect(auth.logout).toHaveBeenCalled();
    expect(screen.getByTestId('location')).toHaveTextContent('/login');
  });
});
