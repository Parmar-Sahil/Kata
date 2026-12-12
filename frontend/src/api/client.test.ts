import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError, apiRequest, setUnauthorizedHandler, tokenStore } from './client';

function mockFetch(status: number, body: unknown) {
  const fetchMock = vi.fn().mockResolvedValue({
    ok: status >= 200 && status < 300,
    status,
    json: () => Promise.resolve(body),
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

/** Resolves with the error a request rejected with (fails the test if it resolved). */
function rejectionOf(promise: Promise<unknown>): Promise<ApiError> {
  return promise.then(
    () => {
      throw new Error('Expected the request to fail');
    },
    (error: ApiError) => error,
  );
}

afterEach(() => {
  vi.unstubAllGlobals();
  setUnauthorizedHandler(null);
});

describe('apiRequest', () => {
  it('sends JSON and the saved Bearer token, and returns the parsed body', async () => {
    tokenStore.set('abc.def.ghi');
    const fetchMock = mockFetch(200, { events: [] });

    const result = await apiRequest('/events/search', { method: 'POST', body: { tickets: 2 } });

    expect(result).toEqual({ events: [] });
    const [url, init] = fetchMock.mock.calls[0]!;
    expect(url).toMatch(/\/events\/search$/);
    expect(init.method).toBe('POST');
    expect(init.body).toBe(JSON.stringify({ tickets: 2 }));
    expect(init.headers).toMatchObject({
      'Content-Type': 'application/json',
      Authorization: 'Bearer abc.def.ghi',
    });
  });

  it('omits the Authorization header when logged out', async () => {
    const fetchMock = mockFetch(200, {});

    await apiRequest('/auth/login', { method: 'POST', body: {} });

    expect(fetchMock.mock.calls[0]![1].headers).not.toHaveProperty('Authorization');
  });

  it('throws an ApiError with the server code, message and field details', async () => {
    mockFetch(409, {
      error: { code: 'NOT_ENOUGH_SEATS', message: 'Only 2 seats left', details: undefined },
    });

    const error = await rejectionOf(apiRequest('/events/1/book', { method: 'POST', body: {} }));

    expect(error).toBeInstanceOf(ApiError);
    expect(error).toMatchObject({ status: 409, code: 'NOT_ENOUGH_SEATS', message: 'Only 2 seats left' });
  });

  it('maps validation details to a field -> message lookup', async () => {
    mockFetch(400, {
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Request validation failed',
        details: [{ field: 'email', message: 'Enter a valid email address' }],
      },
    });

    const error = await rejectionOf(apiRequest('/auth/register', { method: 'POST', body: {} }));

    expect(error.fieldErrors).toEqual({ email: 'Enter a valid email address' });
  });

  it('calls the unauthorized handler on 401 so the app can log out', async () => {
    const onUnauthorized = vi.fn();
    setUnauthorizedHandler(onUnauthorized);
    mockFetch(401, { error: { code: 'INVALID_TOKEN', message: 'Session expired' } });

    await apiRequest('/bookings/me').catch(() => {});

    expect(onUnauthorized).toHaveBeenCalledOnce();
  });

  it('returns undefined for 204 No Content', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({ ok: true, status: 204, json: () => Promise.reject(new Error()) }),
    );

    await expect(apiRequest('/events/1', { method: 'DELETE' })).resolves.toBeUndefined();
  });

  it('turns a network failure into a friendly ApiError', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));

    const error = await rejectionOf(apiRequest('/events'));

    expect(error).toBeInstanceOf(ApiError);
    expect(error.code).toBe('NETWORK_ERROR');
  });
});
