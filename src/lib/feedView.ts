import { z } from "zod";
import type { FeedComment, FeedEntry } from "~/domain/feed";
import { userCanDeleteComment } from "~/domain/rules";
import type { User } from "~/domain/user";

const badgeSchema = z.object({
  id: z.string(),
  label: z.string(),
  imageUrl: z.string().nullable(),
});

const personSchema = z.object({
  id: z.string(),
  displayName: z.string(),
});

const feedEntryViewSchema = z.object({
  kind: z.enum(["proof", "recognition"]),
  proofId: z.string(),
  taskTitle: z.string(),
  textAnswer: z.string().nullable(),
  textMarkdown: z.boolean(),
  categoryName: z.string(),
  points: z.number(),
  taskRemoved: z.boolean(),
  pointsReversed: z.boolean(),
  offFeed: z.enum(["removed", "task"]).nullable(),
  user: personSchema,
  approvedAt: z.string(),
  photoUrls: z.array(z.string()).readonly(),
  likeCount: z.number(),
  commentCount: z.number(),
  likedByUser: z.boolean(),
  reportedByUser: z.boolean(),
  recognitionDescription: z.string().exactOptional(),
  reviewer: personSchema.exactOptional(),
  badges: z.array(badgeSchema).readonly().exactOptional(),
  authorBadges: z.array(badgeSchema).readonly(),
  achievementLinks: z
    .array(
      z.object({
        title: z.string(),
        url: z.string(),
      }),
    )
    .readonly()
    .exactOptional(),
  crowned: z.boolean().exactOptional(),
});

export type FeedEntryView = z.infer<typeof feedEntryViewSchema>;

export const feedPageSchema = z.object({
  entries: z.array(feedEntryViewSchema),
  nextCursor: z.string().nullable(),
});

const commentViewSchema = z.object({
  id: z.string(),
  authorId: z.string(),
  authorName: z.string(),
  body: z.string(),
  createdAt: z.string(),
  deleted: z.boolean(),
  deletable: z.boolean(),
});

export type CommentView = z.infer<typeof commentViewSchema>;

export const commentsResponseSchema = z.object({
  comments: z.array(commentViewSchema),
});

export const toFeedEntryView = (entry: FeedEntry): FeedEntryView => ({
  ...entry,
  approvedAt: entry.approvedAt.toISOString(),
});

export const toCommentView = (comment: FeedComment, user: User | null): CommentView => ({
  id: comment.id,
  authorId: comment.author.id,
  authorName: comment.author.displayName,
  body: comment.body,
  createdAt: comment.createdAt.toISOString(),
  deleted: comment.deletedAt !== null,
  deletable:
    comment.deletedAt === null && userCanDeleteComment(user, { userId: comment.author.id }),
});
