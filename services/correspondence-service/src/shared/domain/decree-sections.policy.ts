import { BadRequestException } from '@nestjs/common'
import { z } from 'zod'

export const decreeDecisionSchema = z.object({
  ordinal: z.string().trim().min(1).max(60),
  content: z.string().trim().min(1).max(4000),
})

export const decreeSectionsSchema = z.object({
  headerTitle: z.string().trim().min(1).max(255),
  aboutTitle: z.string().trim().min(1).max(500),
  considering: z.array(z.string().trim().min(1).max(2000)).default([]),
  recalling: z.array(z.string().trim().min(1).max(2000)).default([]),
  noticing: z.array(z.string().trim().min(1).max(2000)).default([]),
  decisions: z.array(decreeDecisionSchema).min(1),
  copies: z.array(z.string().trim().min(1).max(300)).default([]),
})

export type DecreeDecision = z.infer<typeof decreeDecisionSchema>
export type DecreeSections = z.infer<typeof decreeSectionsSchema>

export function parseDecreeSections(value: unknown): DecreeSections {
  const result = decreeSectionsSchema.safeParse(value)
  if (!result.success) {
    throw new BadRequestException(
      result.error.issues[0]?.message ?? 'Struktur SK tidak valid',
    )
  }
  return result.data
}
