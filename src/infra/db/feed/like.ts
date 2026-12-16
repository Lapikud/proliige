import { and, count, eq } from "drizzle-orm";
import type { LikeRepository } from "~/core/ports/like";
import type { Database } from "../client";
import { proofLikes } from "./model";
import { onlyRow } from "../rows";
import { isOnPost, postValues } from "./post";

export function createLikeRepository(db: Database): LikeRepository {
  return {
    async toggleLike({ post, userId, now }) {
      return db.transaction(async (tx) => {
        const [existing] = await tx
          .select({ id: proofLikes.id })
          .from(proofLikes)
          .where(and(isOnPost(proofLikes, post), eq(proofLikes.userId, userId)))
          .limit(1);

        const liked = existing === undefined;

        if (liked) {
          await tx
            .insert(proofLikes)
            .values({
              ...postValues(post),
              userId,
              createdAt: now,
            })
            .onConflictDoNothing();
        } else {
          await tx.delete(proofLikes).where(eq(proofLikes.id, existing.id));
        }

        const { count: likeCount } = onlyRow(
          await tx.select({ count: count() }).from(proofLikes).where(isOnPost(proofLikes, post)),
        );

        return {
          liked,
          likeCount,
        };
      });
    },
  };
}
