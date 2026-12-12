import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import App from './App';
import { tokenStore } from './api/client';
import { authApi, eventsApi } from './api/endpoints';
import { demoAdmin, demoUser } from './test/renderWithProviders';

vi.mock('./api/endpoints', () => ({
  authApi: { me: vi.fn(), login: vi.fn(), register: vi.fn() },
  eventsApi: { listUpcoming: vi.fn(), search: vi.fn(), book: vi.fn() },
}));

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <App />
    </MemoryRouter>,
  );
}

function logInAs(role: 'USER' | 'ADMIN') {
  tokenStore.set('saved-token');
  vi.mocked(authApi.me).mockResolvedValue({ user: role === 'ADMIN' ? demoAdmin : demoUser });
}

beforeEach(() => {
  vi.mocked(eventsApi.listUpcoming).mockResolvedValue({ events: [] });
});

afterEach(() => {
  tokenStore.clear();
  vi.clearAllMocks();
});

describe('App routing', () => {
  it('sends visitors to the login page', async () => {
    renderAt('/');

    expect(await screen.findByRole('heading', { name: /welcome back/i })).toBeInTheDocument();
  });

  it('restores a saved session and shows the dashboard', async () => {
    logInAs('USER');
    renderAt('/');

    expect(await screen.findByRole('heading', { name: /find your next event/i })).toBeInTheDocument();
  });

  it('sends logged-in users away from the login page', async () => {
    logInAs('USER');
    renderAt('/login');

    expect(await screen.findByRole('heading', { name: /find your next event/i })).toBeInTheDocument();
  });

  it('blocks the admin page for regular users', async () => {
    logInAs('USER');
    renderAt('/admin');

    expect(await screen.findByRole('heading', { name: /admins only/i })).toBeInTheDocument();
  });

  it('shows a 404 page for unknown paths', () => {
    renderAt('/no-such-page');

    expect(screen.getByRole('heading', { name: /page not found/i })).toBeInTheDocument();
  });
});
