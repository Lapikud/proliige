import { z } from "zod";
import { parseLinks } from "~/lib/achievementLinks";
import { hasDuplicates } from "~/domain/duplicates";
import { textUpTo } from "~/actions/text";

const linkSchema = z.object({
  title: textUpTo(100, "link titles").min(1, "Give each achievement link a title."),
  url: z.url("Achievement links must be full URLs like https://example.com.").max(2000),
});

const linksSchema = z.array(linkSchema).max(10, "Add at most 10 achievement links.");

const linksText = z.string().transform((value, context) => {
  const links = linksSchema.safeParse(parseLinks(value));

  if (links.success) {
    return links.data;
  }

  context.addIssue({
    code: "custom",
    message: links.error.issues[0]?.message ?? "Check the achievement links.",
  });

  return z.NEVER;
});

export const createRecognitionBadgeSchema = z.object({
  label: textUpTo(60, "the badge name").min(1, "Give the badge a name."),
  imageUrl: z
    .union([
      z.literal(""),
      z.url("The image must be a full URL like https://example.com/badge.png.").max(2000),
    ])
    .transform((value) => value || null),
});

export const publishRecognitionSchema = z.object({
  recipientIds: z
    .array(z.uuid())
    .min(1, "Choose at least one pixel to recognize.")
    .max(500, "Recognize at most 500 pixels at once.")
    .refine((ids) => !hasDuplicates(ids), "Choose each pixel only once."),
  description: textUpTo(2000, "the description").min(1, "Describe the contribution."),
  descriptionMarkdown: z.boolean(),
  points: z
    .number("Enter a number.")
    .int("Points must be a whole number.")
    .positive("Points must be more than 0.")
    .max(100_000, "Points can be at most 100000."),
  badgeIds: z
    .array(z.uuid())
    .max(10, "Choose at most 10 badges.")
    .refine((ids) => !hasDuplicates(ids), "Choose each badge only once."),
  links: linksText,
});

export const updateRecognitionSchema = publishRecognitionSchema
  .omit({
    recipientIds: true,
    points: true,
  })
  .extend({ id: z.uuid() });

export const setRecognitionHiddenSchema = z.object({
  id: z.uuid(),
  hidden: z.boolean(),
});

export const takeBackRecognitionSchema = z.object({ id: z.uuid() });
