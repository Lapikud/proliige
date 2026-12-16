import { z } from "zod";
import { feedConfig } from "~/config/feed";
import { textUpTo } from "~/actions/text";

const { maxCommentLength } = feedConfig;

export const openPostSchema = z.object({ postId: z.uuid() });

export const likeSchema = z.object({ proofId: z.uuid() });

export const commentSchema = z.object({
  proofId: z.uuid(),
  body: textUpTo(maxCommentLength, "it").min(1, "Write something first."),
});

export const reportSchema = z.object({
  proofId: z.uuid(),
  reason: textUpTo(300, "the reason").min(1, "Say what is wrong with this post."),
});

export const deleteCommentSchema = z.object({ commentId: z.uuid() });
