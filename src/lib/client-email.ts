import { z } from 'zod'

/** Drafts may omit the client inbox; a filled value still has to be a real address. */
export const optionalClientEmail = z.preprocess(
  (value) => {
    if (value === undefined || value === null) return ''
    if (typeof value === 'string') return value.trim().toLowerCase()
    return value
  },
  z.union([z.literal(''), z.string().email().max(200)]),
)
