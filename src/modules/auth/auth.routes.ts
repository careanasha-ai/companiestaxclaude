import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { AuthError, loginUser, registerUser } from './auth.service';

const credentialsSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
});

export async function authRoutes(app: FastifyInstance) {
  app.post('/auth/register', async (req, reply) => {
    const body = credentialsSchema.parse(req.body);
    try {
      const { user, token } = await registerUser(body.email, body.password);
      return reply.code(201).send({ id: user.id, email: user.email, token });
    } catch (err) {
      if (err instanceof AuthError) return reply.code(409).send({ error: err.message });
      throw err;
    }
  });

  app.post('/auth/login', async (req, reply) => {
    const body = credentialsSchema.parse(req.body);
    try {
      const { user, token } = await loginUser(body.email, body.password);
      return reply.send({ id: user.id, email: user.email, token });
    } catch (err) {
      if (err instanceof AuthError) return reply.code(401).send({ error: err.message });
      throw err;
    }
  });
}
