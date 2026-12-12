import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ApiError } from '../api/client';
import { fakeAuth, renderWithProviders } from '../test/renderWithProviders';
import LoginPage from './LoginPage';

const anonymous = () => fakeAuth({ user: null });

describe('LoginPage', () => {
  it('shows field errors and does not call the API when the form is empty', async () => {
    const auth = anonymous();
    renderWithProviders(<LoginPage />, { route: '/login', auth });

    await userEvent.click(screen.getByRole('button', { name: /log in/i }));

    expect(screen.getByText('Email is required')).toBeInTheDocument();
    expect(screen.getByText('Password is required')).toBeInTheDocument();
    expect(auth.login).not.toHaveBeenCalled();
  });

  it('rejects an invalid email address before submitting', async () => {
    const auth = anonymous();
    renderWithProviders(<LoginPage />, { route: '/login', auth });

    await userEvent.type(screen.getByLabelText(/email/i), 'not-an-email');
    await userEvent.type(screen.getByLabelText(/password/i), 'secret123');
    await userEvent.click(screen.getByRole('button', { name: /log in/i }));

    expect(screen.getByText('Enter a valid email address')).toBeInTheDocument();
    expect(auth.login).not.toHaveBeenCalled();
  });

  it('logs in with the entered credentials and goes to the dashboard', async () => {
    const auth = anonymous();
    renderWithProviders(<LoginPage />, { route: '/login', auth });

    await userEvent.type(screen.getByLabelText(/email/i), 'asha@example.com');
    await userEvent.type(screen.getByLabelText(/password/i), 'secret123');
    await userEvent.click(screen.getByRole('button', { name: /log in/i }));

    expect(auth.login).toHaveBeenCalledWith('asha@example.com', 'secret123');
    expect(await screen.findByTestId('location')).toHaveTextContent(/^\/$/);
  });

  it('returns to the page the user originally asked for', async () => {
    const auth = anonymous();
    renderWithProviders(<LoginPage />, {
      route: '/login',
      auth,
      initialState: { from: '/bookings' },
    });

    await userEvent.type(screen.getByLabelText(/email/i), 'asha@example.com');
    await userEvent.type(screen.getByLabelText(/password/i), 'secret123');
    await userEvent.click(screen.getByRole('button', { name: /log in/i }));

    expect(await screen.findByTestId('location')).toHaveTextContent('/bookings');
  });

  it('shows the server error when the credentials are wrong', async () => {
    const auth = anonymous();
    auth.login = vi
      .fn()
      .mockRejectedValue(new ApiError(401, 'INVALID_CREDENTIALS', 'Invalid email or password'));
    renderWithProviders(<LoginPage />, { route: '/login', auth });

    await userEvent.type(screen.getByLabelText(/email/i), 'asha@example.com');
    await userEvent.type(screen.getByLabelText(/password/i), 'wrong-pass');
    await userEvent.click(screen.getByRole('button', { name: /log in/i }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid email or password');
    expect(screen.getByTestId('location')).toHaveTextContent('/login');
  });
});
