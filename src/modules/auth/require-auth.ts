import type { FastifyReply, FastifyRequest } from 'fastify';
import { verifyToken } from './jwt';

declare module 'fastify' {
  interface FastifyRequest {
    userId?: string;
  }
}

export async function requireAuth(req: FastifyRequest, reply: FastifyReply) {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) {
    return reply.code(401).send({ error: 'Missing bearer token' });
  }
  try {
    const payload = verifyToken(header.slice('Bearer '.length));
    req.userId = payload.userId;
  } catch {
    return reply.code(401).send({ error: 'Invalid or expired token' });
  }
}
