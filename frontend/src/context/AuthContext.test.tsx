import { act, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { tokenStore } from '../api/client';
import { authApi } from '../api/endpoints';
import { AuthProvider, useAuth } from './AuthContext';

vi.mock('../api/endpoints', () => ({
  authApi: { login: vi.fn(), register: vi.fn(), me: vi.fn() },
}));

const user = { id: 'u1', name: 'Asha', email: 'asha@example.com', role: 'USER' as const };

let auth: ReturnType<typeof useAuth>;
function Probe() {
  auth = useAuth();
  return <p data-testid="status">{auth.status}:{auth.user?.email ?? 'none'}</p>;
}

const renderProvider = () =>
  render(
    <AuthProvider>
      <Probe />
    </AuthProvider>,
  );

beforeEach(() => {
  vi.mocked(authApi.me).mockReset();
  vi.mocked(authApi.login).mockReset();
  vi.mocked(authApi.register).mockReset();
});

describe('AuthProvider', () => {
  it('is anonymous straight away when no token is saved', () => {
    renderProvider();

    expect(screen.getByTestId('status')).toHaveTextContent('anonymous:none');
    expect(authApi.me).not.toHaveBeenCalled();
  });

  it('restores the session from a saved token', async () => {
    tokenStore.set('saved-token');
    vi.mocked(authApi.me).mockResolvedValue({ user });

    renderProvider();

    expect(screen.getByTestId('status')).toHaveTextContent('loading');
    await waitFor(() =>
      expect(screen.getByTestId('status')).toHaveTextContent('authenticated:asha@example.com'),
    );
  });

  it('drops a saved token the server no longer accepts', async () => {
    tokenStore.set('expired-token');
    vi.mocked(authApi.me).mockRejectedValue(new Error('401'));

    renderProvider();

    await waitFor(() => expect(screen.getByTestId('status')).toHaveTextContent('anonymous'));
    expect(tokenStore.get()).toBeNull();
  });

  it('saves the token on login and clears it on logout', async () => {
    vi.mocked(authApi.login).mockResolvedValue({ token: 'new-token', user });
    renderProvider();

    await act(() => auth.login('asha@example.com', 'secret123'));

    expect(tokenStore.get()).toBe('new-token');
    expect(screen.getByTestId('status')).toHaveTextContent('authenticated:asha@example.com');

    act(() => auth.logout());

    expect(tokenStore.get()).toBeNull();
    expect(screen.getByTestId('status')).toHaveTextContent('anonymous:none');
  });

  it('logs the user in right after registering', async () => {
    vi.mocked(authApi.register).mockResolvedValue({ user });
    vi.mocked(authApi.login).mockResolvedValue({ token: 'fresh-token', user });
    renderProvider();

    await act(() => auth.register('Asha', 'asha@example.com', 'secret123'));

    expect(authApi.login).toHaveBeenCalledWith({ email: 'asha@example.com', password: 'secret123' });
    expect(tokenStore.get()).toBe('fresh-token');
  });
});
