import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { describe, expect, it } from 'vitest';
import { AuthContext, type AuthContextValue } from '../context/AuthContext';
import { demoAdmin, demoUser, fakeAuth } from '../test/renderWithProviders';
import { AdminRoute, ProtectedRoute } from './RouteGuards';

function renderGuarded(guard: 'protected' | 'admin', auth: AuthContextValue) {
  const Guard = guard === 'protected' ? ProtectedRoute : AdminRoute;
  render(
    <AuthContext.Provider value={auth}>
      <MemoryRouter initialEntries={['/secret']}>
        <Routes>
          <Route element={<Guard />}>
            <Route path="/secret" element={<p>Secret content</p>} />
          </Route>
          <Route path="/login" element={<p>Login page</p>} />
        </Routes>
      </MemoryRouter>
    </AuthContext.Provider>,
  );
}

describe('ProtectedRoute', () => {
  it('sends anonymous visitors to the login page', () => {
    renderGuarded('protected', fakeAuth({ user: null }));

    expect(screen.getByText('Login page')).toBeInTheDocument();
    expect(screen.queryByText('Secret content')).not.toBeInTheDocument();
  });

  it('shows the page to logged-in users', () => {
    renderGuarded('protected', fakeAuth({ user: demoUser }));

    expect(screen.getByText('Secret content')).toBeInTheDocument();
  });

  it('shows a loading state while the session is being restored', () => {
    renderGuarded('protected', fakeAuth({ user: null, status: 'loading' }));

    expect(screen.getByRole('status')).toHaveTextContent(/loading/i);
    expect(screen.queryByText('Login page')).not.toBeInTheDocument();
  });
});

describe('AdminRoute', () => {
  it('blocks regular users with an explanation', () => {
    renderGuarded('admin', fakeAuth({ user: demoUser }));

    expect(screen.getByRole('heading', { name: /admins only/i })).toBeInTheDocument();
    expect(screen.queryByText('Secret content')).not.toBeInTheDocument();
  });

  it('lets admins through', () => {
    renderGuarded('admin', fakeAuth({ user: demoAdmin }));

    expect(screen.getByText('Secret content')).toBeInTheDocument();
  });

  it('sends anonymous visitors to the login page', () => {
    renderGuarded('admin', fakeAuth({ user: null }));

    expect(screen.getByText('Login page')).toBeInTheDocument();
  });
});
