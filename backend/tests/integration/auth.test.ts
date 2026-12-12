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
});
