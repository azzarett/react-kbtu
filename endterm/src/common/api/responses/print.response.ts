import { z } from 'zod'

const metadata = z.string().nullish()
const imageId = z.string().min(1)

const thumbnail = z.object({
  alt_text: metadata,
  lqip: metadata,
}).nullish()

const printSummary = z.object({
  id: z.number().int().positive(),
  title: z.string(),
  image_id: imageId,
  artist_title: metadata,
  date_display: metadata,
  classification_title: metadata,
  thumbnail,
})

export const printsResponse = z.object({
  data: z.array(printSummary),
  pagination: z.object({
    total: z.number().int().nonnegative(),
    total_pages: z.number().int().nonnegative(),
  }),
})

export const printResponse = z.object({
  data: printSummary.extend({
    image_id: imageId.nullable(),
    artwork_type_id: z.number().int().nullable(),
    is_public_domain: z.boolean(),
    artist_id: z.number().int().positive().nullish(),
    artist_display: metadata,
    artwork_type_title: metadata,
    credit_line: metadata,
    department_title: metadata,
    dimensions: metadata,
    main_reference_number: metadata,
    medium_display: metadata,
    place_of_origin: metadata,
    style_title: metadata,
  }),
})

export type PrintSummary = z.infer<typeof printSummary>
