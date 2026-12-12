import bcrypt from 'bcryptjs';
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
