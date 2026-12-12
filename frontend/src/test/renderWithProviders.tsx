import { render } from '@testing-library/react';
import type { ReactElement } from 'react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router';
import { vi } from 'vitest';
import type { User } from '../api/types';
import { AuthContext, type AuthContextValue } from '../context/AuthContext';
import { ToastProvider } from '../context/ToastContext';

export const demoUser: User = { id: 'u1', name: 'Asha Patel', email: 'asha@example.com', role: 'USER' };
export const demoAdmin: User = { id: 'a1', name: 'Admin', email: 'admin@example.com', role: 'ADMIN' };

export function fakeAuth(overrides: Partial<AuthContextValue> = {}): AuthContextValue {
  const user = overrides.user === undefined ? demoUser : overrides.user;
  return {
    user,
    status: user ? 'authenticated' : 'anonymous',
    login: vi.fn().mockResolvedValue(user),
    register: vi.fn().mockResolvedValue(user),
    logout: vi.fn(),
    ...overrides,
  };
}

/** Shows the current path so tests can assert on navigation. */
function LocationProbe() {
  const location = useLocation();
  return <div data-testid="location">{location.pathname}</div>;
}

interface Options {
  route?: string;
  path?: string;
  auth?: AuthContextValue;
  initialState?: unknown;
  extraRoutes?: ReactElement;
}

/**
 * Renders a page inside a router and fake auth/toast providers.
 * `path` is the route pattern the element is mounted on (defaults to the route).
 */
export function renderWithProviders(element: ReactElement, options: Options = {}) {
  const route = options.route ?? '/';
  const auth = options.auth ?? fakeAuth();
  const utils = render(
    <AuthContext.Provider value={auth}>
      <ToastProvider>
        <MemoryRouter initialEntries={[{ pathname: route, state: options.initialState }]}>
          <Routes>
            <Route path={options.path ?? route} element={element} />
            {options.extraRoutes}
            <Route path="*" element={<p>Other page</p>} />
          </Routes>
          <LocationProbe />
        </MemoryRouter>
      </ToastProvider>
    </AuthContext.Provider>,
  );
  return { ...utils, auth };
}
