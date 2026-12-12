import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ApiError } from '../api/client';
import { fakeAuth, renderWithProviders } from '../test/renderWithProviders';
import RegisterPage from './RegisterPage';

async function fillForm(name: string, email: string, password: string) {
  if (name) await userEvent.type(screen.getByLabelText(/full name/i), name);
  if (email) await userEvent.type(screen.getByLabelText(/email/i), email);
  if (password) await userEvent.type(screen.getByLabelText(/password/i), password);
  await userEvent.click(screen.getByRole('button', { name: /create account/i }));
}

describe('RegisterPage', () => {
  it('requires a password of at least 8 characters', async () => {
    const auth = fakeAuth({ user: null });
    renderWithProviders(<RegisterPage />, { route: '/register', auth });

    await fillForm('Asha', 'asha@example.com', 'short');

    expect(screen.getByText('Password must be at least 8 characters')).toBeInTheDocument();
    expect(auth.register).not.toHaveBeenCalled();
  });

  it('creates the account, which logs the user in, then goes to the dashboard', async () => {
    const auth = fakeAuth({ user: null });
    renderWithProviders(<RegisterPage />, { route: '/register', auth });

    await fillForm('Asha Patel', 'asha@example.com', 'secret123');

    expect(auth.register).toHaveBeenCalledWith('Asha Patel', 'asha@example.com', 'secret123');
    expect(await screen.findByTestId('location')).toHaveTextContent(/^\/$/);
  });

  it('shows a server error next to the field it belongs to', async () => {
    const auth = fakeAuth({ user: null });
    auth.register = vi
      .fn()
      .mockRejectedValue(
        new ApiError(409, 'EMAIL_TAKEN', 'An account with this email already exists'),
      );
    renderWithProviders(<RegisterPage />, { route: '/register', auth });

    await fillForm('Asha', 'asha@example.com', 'secret123');

    expect(await screen.findByText('An account with this email already exists')).toBeInTheDocument();
    expect(screen.getByLabelText(/email/i)).toHaveAttribute('aria-invalid', 'true');
  });
});

describe('RegisterPage limits', () => {
  it('rejects passwords longer than 72 characters with a clear message', async () => {
    const auth = fakeAuth({ user: null });
    renderWithProviders(<RegisterPage />, { route: '/register', auth });

    await userEvent.type(screen.getByLabelText(/full name/i), 'Asha');
    await userEvent.type(screen.getByLabelText(/email/i), 'asha@example.com');
    await userEvent.click(screen.getByLabelText(/password/i));
    await userEvent.paste('a'.repeat(73));
    await userEvent.click(screen.getByRole('button', { name: /create account/i }));

    expect(screen.getByText('Password must be at most 72 characters')).toBeInTheDocument();
    expect(auth.register).not.toHaveBeenCalled();
  });

  it('rejects names longer than 100 characters', async () => {
    const auth = fakeAuth({ user: null });
    renderWithProviders(<RegisterPage />, { route: '/register', auth });

    await userEvent.click(screen.getByLabelText(/full name/i));
    await userEvent.paste('N'.repeat(101));
    await userEvent.type(screen.getByLabelText(/email/i), 'asha@example.com');
    await userEvent.type(screen.getByLabelText(/password/i), 'secret123');
    await userEvent.click(screen.getByRole('button', { name: /create account/i }));

    expect(screen.getByText('Name must be at most 100 characters')).toBeInTheDocument();
    expect(auth.register).not.toHaveBeenCalled();
  });
});
