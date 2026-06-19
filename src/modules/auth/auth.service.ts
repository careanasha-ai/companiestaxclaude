import bcrypt from 'bcryptjs';
import { prisma } from '../../lib/prisma';
import { signToken } from './jwt';

export class AuthError extends Error {}

export async function registerUser(email: string, password: string) {
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) throw new AuthError('An account with this email already exists');

  const passwordHash = await bcrypt.hash(password, 12);
  const user = await prisma.user.create({ data: { email, passwordHash } });
  return { user, token: signToken({ userId: user.id }) };
}

export async function loginUser(email: string, password: string) {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) throw new AuthError('Invalid email or password');

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) throw new AuthError('Invalid email or password');

  return { user, token: signToken({ userId: user.id }) };
}
