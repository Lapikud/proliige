"use server";

import { toCommentView, toFeedEntryView } from "~/lib/feedView";
import { userCanModeratePosts, userCanReactToProofs } from "~/domain/rules";
import { commentService, feedService, likeService, proofService } from "~/infra";
import { action } from "~/lib/action";
import {
  commentSchema,
  deleteCommentSchema,
  likeSchema,
  openPostSchema,
  reportSchema,
} from "./schema";

export const openPostAction = action(openPostSchema, async (user, { postId }) => {
  const entry = await feedService.getPost(user, postId);

  return {
    entry: toFeedEntryView(entry),
    canReact: userCanReactToProofs(user),
    readOnly: entry.offFeed !== null && !userCanModeratePosts(user),
  };
});

export const toggleLikeAction = action(likeSchema, (user, { proofId }) =>
  likeService.toggleLike(user, proofId),
);

export const addCommentAction = action(
  commentSchema,
  async (user, comment) => toCommentView(await commentService.addComment(user, comment), user),
  { revalidate: ["/"] },
);

export const deleteCommentAction = action(
  deleteCommentSchema,
  async (user, { commentId }) => {
    await commentService.deleteComment(user, commentId);
  },
  { revalidate: ["/"] },
);

export const reportPostAction = action(
  reportSchema,
  async (user, { proofId, reason }) => {
    await proofService.reportProof(user, {
      proofId,
      reason,
    });
  },
  { revalidate: ["/admin/review"] },
);
