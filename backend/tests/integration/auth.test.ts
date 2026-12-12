import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import request from 'supertest';
import { describe, expect, it } from 'vitest';
import { createApp } from '../../src/app';

const app = createApp();

const validUser = {
  name: 'Asha Patel',
  email: 'asha@example.com',
  password: 'secret123',
};

describe('POST /api/auth/register', () => {
  it('creates a user and returns 201 without exposing the password', async () => {
    const response = await request(app).post('/api/auth/register').send(validUser);

    expect(response.status).toBe(201);
    expect(response.body.user).toMatchObject({
      id: expect.any(String),
      name: 'Asha Patel',
      email: 'asha@example.com',
      role: 'USER',
    });
    expect(JSON.stringify(response.body)).not.toContain('secret123');
    expect(response.body.user).not.toHaveProperty('password');
    expect(response.body.user).not.toHaveProperty('passwordHash');
  });

  it('stores the password as a bcrypt hash, never in plain text', async () => {
    await request(app).post('/api/auth/register').send(validUser);

    const stored = await mongoose.connection
      .collection('users')
      .findOne({ email: 'asha@example.com' });

    expect(stored?.passwordHash).toBeDefined();
    expect(stored?.passwordHash).not.toBe('secret123');
    expect(await bcrypt.compare('secret123', stored!.passwordHash)).toBe(true);
  });

  it('rejects an email that is already registered with 409', async () => {
    await request(app).post('/api/auth/register').send(validUser);

    const response = await request(app).post('/api/auth/register').send(validUser);

    expect(response.status).toBe(409);
    expect(response.body.error).toMatchObject({
      code: 'EMAIL_TAKEN',
      message: expect.any(String),
    });
  });

  it('treats emails case-insensitively when checking for duplicates', async () => {
    await request(app).post('/api/auth/register').send(validUser);

    const response = await request(app)
      .post('/api/auth/register')
      .send({ ...validUser, email: '  ASHA@Example.com ' });

    expect(response.status).toBe(409);
  });

  it.each([
    ['an invalid email', { ...validUser, email: 'not-an-email' }, 'email'],
    ['a password shorter than 8 characters', { ...validUser, password: 'short' }, 'password'],
    ['a missing name', { email: validUser.email, password: validUser.password }, 'name'],
    ['a blank name', { ...validUser, name: '   ' }, 'name'],
  ])('rejects %s with 400 and names the bad field', async (_case, body, field) => {
    const response = await request(app).post('/api/auth/register').send(body);

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
    expect(response.body.error.details).toEqual(
      expect.arrayContaining([expect.objectContaining({ field })]),
    );
  });

  it('ignores a role in the request body, so nobody can self-register as admin', async () => {
    const response = await request(app)
      .post('/api/auth/register')
      .send({ ...validUser, role: 'ADMIN' });

    expect(response.status).toBe(201);
    expect(response.body.user.role).toBe('USER');
  });
});

describe('POST /api/auth/login', () => {
  async function registerAsha() {
    await request(app).post('/api/auth/register').send(validUser);
  }

  it('returns 200 with a JWT and the public user for valid credentials', async () => {
    await registerAsha();

    const response = await request(app)
      .post('/api/auth/login')
      .send({ email: validUser.email, password: validUser.password });

    expect(response.status).toBe(200);
    expect(response.body.token).toEqual(expect.any(String));
    expect(response.body.user).toMatchObject({ email: 'asha@example.com', role: 'USER' });

    const payload = jwt.verify(response.body.token, process.env.JWT_SECRET!) as jwt.JwtPayload;
    expect(payload.sub).toBe(response.body.user.id);
    expect(payload.role).toBe('USER');
  });

  it('accepts the email in any letter case', async () => {
    await registerAsha();

    const response = await request(app)
      .post('/api/auth/login')
      .send({ email: 'ASHA@example.COM', password: validUser.password });

    expect(response.status).toBe(200);
  });

  it('returns the same 401 for a wrong password and an unknown email (no account enumeration)', async () => {
    await registerAsha();

    const wrongPassword = await request(app)
      .post('/api/auth/login')
      .send({ email: validUser.email, password: 'wrong-password' });
    const unknownEmail = await request(app)
      .post('/api/auth/login')
      .send({ email: 'nobody@example.com', password: validUser.password });

    expect(wrongPassword.status).toBe(401);
    expect(unknownEmail.status).toBe(401);
    expect(wrongPassword.body.error.code).toBe('INVALID_CREDENTIALS');
    expect(unknownEmail.body.error).toEqual(wrongPassword.body.error);
  });

  it('rejects a missing password with 400', async () => {
    const response = await request(app).post('/api/auth/login').send({ email: validUser.email });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
  });
});
