import { and, asc, eq, getTableColumns, gte } from "drizzle-orm";
import type { CommentRepository } from "~/core/ports/comment";
import { DELETED_COMMENT_PLACEHOLDER, type FeedComment } from "~/domain/feed";
import type { Database } from "../client";
import { users, publicUserColumns } from "../user/model";
import { proofComments } from "./model";
import { onlyRow } from "../rows";
import { isOnPost, postValues } from "./post";
import type { PublicUserView } from "~/domain/user";

export function createCommentRepository(db: Database): CommentRepository {
  return {
    async listComments(post) {
      const rows = await selectComments(db)
        .where(isOnPost(proofComments, post))
        .orderBy(asc(proofComments.createdAt));

      return rows.map((row) => toComment(row));
    },

    async addComment({ post, userId, body, now }) {
      const row = onlyRow(
        await db
          .insert(proofComments)
          .values({
            ...postValues(post),
            userId,
            body,
            createdAt: now,
          })
          .returning(),
      );

      const author = onlyRow(
        await db.select(publicUserColumns).from(users).where(eq(users.id, userId)).limit(1),
      );

      return toComment({
        ...row,
        author,
      });
    },

    async recentCommentTimes(userId, since) {
      const rows = await db
        .select({ createdAt: proofComments.createdAt })
        .from(proofComments)
        .where(and(eq(proofComments.userId, userId), gte(proofComments.createdAt, since)));

      return rows.map((r) => r.createdAt);
    },

    async findComment(id) {
      const [row] = await selectComments(db).where(eq(proofComments.id, id)).limit(1);

      return row === undefined
        ? null
        : {
            ...toComment(row),
            userId: row.author.id,
          };
    },

    async softDeleteComment(id, now) {
      await db
        .update(proofComments)
        .set({
          deletedAt: now,
          body: "",
        })
        .where(eq(proofComments.id, id));
    },
  };
}

const selectComments = (db: Database) =>
  db
    .select({
      ...getTableColumns(proofComments),
      author: publicUserColumns,
    })
    .from(proofComments)
    .innerJoin(users, eq(users.id, proofComments.userId));

type CommentRow = typeof proofComments.$inferSelect & { readonly author: PublicUserView };

const toComment = (row: CommentRow): FeedComment => ({
  id: row.id,
  proofId: row.proofId ?? row.recognitionId ?? "",
  author: row.author,
  body: row.deletedAt === null ? row.body : DELETED_COMMENT_PLACEHOLDER,
  createdAt: row.createdAt,
  deletedAt: row.deletedAt,
});
