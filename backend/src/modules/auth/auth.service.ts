import bcrypt from 'bcryptjs';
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

export async function registerUser(input: RegisterInput): Promise<PublicUser> {
  const passwordHash = await bcrypt.hash(input.password, PASSWORD_SALT_ROUNDS);
  const user = await UserModel.create({ name: input.name, email: input.email, passwordHash });
  return toPublicUser(user);
}
