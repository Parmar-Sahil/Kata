import express from 'express';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../../src/app';
import { authenticate } from '../../src/middleware/authenticate';
import { errorHandler } from '../../src/middleware/errorHandler';
import { requireAdmin } from '../../src/middleware/requireAdmin';
import { UserModel } from '../../src/modules/users/user.model';
import { createAdmin, createUser } from '../helpers/factories';

const app = createApp();

describe('authenticate (via GET /api/auth/me)', () => {
  it('returns the current user for a valid Bearer token', async () => {
    const user = await createUser();

    const response = await request(app).get('/api/auth/me').set('Authorization', user.auth);

    expect(response.status).toBe(200);
    expect(response.body.user).toMatchObject({ id: user.id, email: user.email, role: 'USER' });
  });

  it('returns 401 when no token is sent', async () => {
    const response = await request(app).get('/api/auth/me');

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe('UNAUTHORIZED');
  });

  it('returns 401 when the header is not a Bearer token', async () => {
    const user = await createUser();

    const response = await request(app).get('/api/auth/me').set('Authorization', user.token);

    expect(response.status).toBe(401);
  });

  it('returns 401 for a token signed with a different secret', async () => {
    const user = await createUser();
    const forged = jwt.sign({ role: 'ADMIN' }, 'some-other-secret-value', { subject: user.id });

    const response = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${forged}`);

    expect(response.status).toBe(401);
  });

  it('returns 401 for an expired token', async () => {
    const user = await createUser();
    const expired = jwt.sign({ role: 'USER' }, process.env.JWT_SECRET!, {
      subject: user.id,
      expiresIn: -10,
    });

    const response = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${expired}`);

    expect(response.status).toBe(401);
  });

  it('returns 401 when the user behind a valid token no longer exists', async () => {
    const user = await createUser();
    await UserModel.deleteOne({ _id: user.id });

    const response = await request(app).get('/api/auth/me').set('Authorization', user.auth);

    expect(response.status).toBe(401);
  });
});

describe('requireAdmin', () => {
  const adminOnlyApp = express();
  adminOnlyApp.get('/admin-only', authenticate, requireAdmin, (_req, res) => {
    res.json({ ok: true });
  });
  adminOnlyApp.use(errorHandler);

  it('returns 403 for a logged-in regular user', async () => {
    const user = await createUser();

    const response = await request(adminOnlyApp).get('/admin-only').set('Authorization', user.auth);

    expect(response.status).toBe(403);
    expect(response.body.error.code).toBe('FORBIDDEN');
  });

  it('lets an admin through', async () => {
    const admin = await createAdmin();

    const response = await request(adminOnlyApp).get('/admin-only').set('Authorization', admin.auth);

    expect(response.status).toBe(200);
  });

  it('uses the role stored in the database, not the one in the token', async () => {
    const user = await createUser();
    const tokenClaimingAdmin = jwt.sign({ role: 'ADMIN' }, process.env.JWT_SECRET!, {
      subject: user.id,
    });

    const response = await request(adminOnlyApp)
      .get('/admin-only')
      .set('Authorization', `Bearer ${tokenClaimingAdmin}`);

    expect(response.status).toBe(403);
  });
});
