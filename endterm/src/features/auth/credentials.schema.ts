import { z } from 'zod'

export const loginSchema = z.object({
  email: z.string().trim().pipe(z.email('Enter a valid email address.')),
  password: z.string().min(1, 'Enter your password.'),
})

export const signupSchema = loginSchema.extend({
  password: z.string()
    .min(8, 'Use at least 8 characters in your password.')
    .regex(/\p{Nd}/u, 'Include at least one number in your password.')
    .regex(/[\p{P}\p{S}]/u, 'Include at least one special character in your password.'),
  confirmation: z.string().min(1, 'Confirm your password.'),
}).refine(({ password, confirmation }) => password === confirmation, {
  message: 'The passwords do not match.',
  path: ['confirmation'],
})
