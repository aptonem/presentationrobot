import { z } from "zod";

export const authUserSchema = z.object({
  id: z.string().uuid(),
  email: z.string().email(),
  name: z.string().min(1)
});

export type AuthUser = z.infer<typeof authUserSchema>;

export const generationRequestSchema = z.object({
  topic: z.string().min(3),
  audience: z.string().min(2),
  tone: z.string().min(2),
  language: z.string().min(2),
  slideCount: z.number().int().min(3).max(30)
});

export type GenerationRequest = z.infer<typeof generationRequestSchema>;

export const generatedSlideSchema = z.object({
  title: z.string().min(3),
  bullets: z.array(z.string().min(2)).min(2).max(6),
  speakerNotes: z.string().min(10),
  visualHint: z.string().min(3)
});

export const generatedDeckSchema = z.object({
  deckTitle: z.string().min(3),
  summary: z.string().min(10),
  slides: z.array(generatedSlideSchema).min(3).max(30)
});

export type GeneratedDeck = z.infer<typeof generatedDeckSchema>;

export const QUEUES = {
  GENERATION: "deck-generation",
  EXPORT: "deck-export"
} as const;
