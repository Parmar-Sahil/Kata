import bcrypt from 'bcryptjs';
import { ConflictError, UnauthorizedError } from '../../shared/errors';
import { UserModel, type Role, type UserDocument } from '../users/user.model';
import type { LoginBody, RegisterBody } from './auth.schemas';
import { signAccessToken } from './token';

const PASSWORD_SALT_ROUNDS = 10;
// Compared against when the email is unknown, so both failure paths take similar time.
const DUMMY_PASSWORD_HASH = bcrypt.hashSync('dummy-password-for-timing', PASSWORD_SALT_ROUNDS);

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  role: Role;
}

export interface LoginResult {
  token: string;
  user: PublicUser;
}

export function toPublicUser(user: UserDocument): PublicUser {
  return { id: user.id, name: user.name, email: user.email, role: user.role };
}

function normaliseEmail(email: string): string {
  return email.trim().toLowerCase();
}

function emailTakenError(): ConflictError {
  return new ConflictError('EMAIL_TAKEN', 'An account with this email already exists');
}

function isDuplicateKeyError(error: unknown): boolean {
  return typeof error === 'object' && error !== null && (error as { code?: number }).code === 11000;
}

export async function registerUser(input: RegisterBody): Promise<PublicUser> {
  const email = normaliseEmail(input.email);

  if (await UserModel.exists({ email })) {
    throw emailTakenError();
  }

  const passwordHash = await bcrypt.hash(input.password, PASSWORD_SALT_ROUNDS);
  try {
    const user = await UserModel.create({ name: input.name, email, passwordHash });
    return toPublicUser(user);
  } catch (error) {
    // Two sign-ups with the same email at the same moment: the unique index wins.
    if (isDuplicateKeyError(error)) throw emailTakenError();
    throw error;
  }
}

export async function loginUser(input: LoginBody): Promise<LoginResult> {
  const user = await UserModel.findOne({ email: normaliseEmail(input.email) });
  const passwordMatches = await bcrypt.compare(
    input.password,
    user?.passwordHash ?? DUMMY_PASSWORD_HASH,
  );

  if (!user || !passwordMatches) {
    // Same error for both cases so attackers can't discover which emails exist.
    throw new UnauthorizedError('Invalid email or password', 'INVALID_CREDENTIALS');
  }

  return {
    token: signAccessToken({ userId: user.id, role: user.role }),
    user: toPublicUser(user),
  };
}
