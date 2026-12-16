import { eq } from "drizzle-orm";
import type { PostRef } from "~/domain/feed";
import type { proofComments, proofLikes } from "./model";

type Reaction = typeof proofComments | typeof proofLikes;

export const isOnPost = (reactions: Reaction, post: PostRef) =>
  eq(post.kind === "proof" ? reactions.proofId : reactions.recognitionId, post.id);

export const postValues = (post: PostRef) =>
  post.kind === "proof" ? { proofId: post.id } : { recognitionId: post.id };
