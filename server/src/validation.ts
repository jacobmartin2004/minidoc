import { z } from "zod";

export const createDocumentSchema = z.object({
  title: z.string().trim().min(1).max(120).optional(),
  content: z.unknown().optional(),
});

export const updateDocumentSchema = z
  .object({
    title: z.string().trim().min(1).max(120).optional(),
    content: z.unknown().optional(),
  })
  .refine((value) => value.title !== undefined || value.content !== undefined, {
    message: "Provide at least one field to update",
  });

export const shareDocumentSchema = z.object({
  sharedWithUserId: z.string().trim().min(1),
});
