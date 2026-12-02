import { z } from 'zod';

export const loginSchema = z.object({
  usuario: z.string().trim().min(1).max(100),
  password: z.string().min(1).max(200),
});
export type Login = z.infer<typeof loginSchema>;
