import { z } from "zod";
import { ownTaskSchema } from "../proof/schema";

export const approveSchema = z.object({
  proofId: z.string().min(1),
  edit: ownTaskSchema
    .pick({
      title: true,
      description: true,
      categoryId: true,
      points: true,
    })
    .partial()
    .optional(),
});

export const approveManySchema = z.object({
  proofIds: z
    .array(z.uuid())
    .min(1, "Choose at least one proof.")
    .max(100, "Approve at most 100 proofs at once.")
    .refine((ids) => new Set(ids).size === ids.length, "Choose each proof only once."),
});

const reasonSchema = z.string().trim().max(300, "Keep the reason under 300 characters.");

export const rejectSchema = z.object({
  proofId: z.string().min(1),
  reason: reasonSchema.min(1, "Tell the pixel what to fix."),
});

export const undoApprovalSchema = z.object({
  proofIds: z
    .array(z.uuid())
    .min(1, "Choose at least one proof.")
    .max(100, "Undo at most 100 approvals at once."),
});

export const setProofHiddenSchema = z.object({
  proofId: z.uuid(),
  hidden: z.boolean(),
});

export const unapproveSchema = z.object({
  proofId: z.string().min(1),
  reason: reasonSchema,
});

export const dismissReportsSchema = z.object({ proofId: z.uuid() });

export type RejectValues = z.infer<typeof rejectSchema>;
