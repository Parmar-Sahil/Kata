import bcrypt from 'bcryptjs';
import { signAccessToken } from '../../src/modules/auth/token';
import { UserModel, type Role } from '../../src/modules/users/user.model';

let userCounter = 0;

export interface TestUser {
  id: string;
  email: string;
  role: Role;
  token: string;
  /** Ready-to-use header value: `Bearer <token>` */
  auth: string;
}

/** Creates a user directly in the DB and returns a valid token for them. */
export async function createUser(role: Role = 'USER', overrides: { email?: string } = {}): Promise<TestUser> {
  userCounter += 1;
  const email = overrides.email ?? `user${userCounter}@example.com`;
  const user = await UserModel.create({
    name: `Test ${role} ${userCounter}`,
    email,
    // Low cost factor keeps tests fast; real hashing is covered in auth tests.
    passwordHash: await bcrypt.hash('password123', 4),
    role,
  });
  const token = signAccessToken({ userId: user.id, role: user.role });
  return { id: user.id, email, role, token, auth: `Bearer ${token}` };
}

export const createAdmin = () => createUser('ADMIN');
