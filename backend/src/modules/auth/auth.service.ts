import bcrypt from 'bcryptjs';
import { ConflictError } from '../../shared/errors';
import { UserModel, type Role, type UserDocument } from '../users/user.model';

const PASSWORD_SALT_ROUNDS = 10;

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  role: Role;
}

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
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

export async function registerUser(input: RegisterInput): Promise<PublicUser> {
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
