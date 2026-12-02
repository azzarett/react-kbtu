import { z } from 'zod'

export const artistResponse = z.object({
  data: z.object({
    id: z.number().int().positive(),
    title: z.string(),
    birth_date: z.number().int().nullable(),
    death_date: z.number().int().nullable(),
  }),
})
