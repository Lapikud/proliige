import {
  and,
  asc,
  desc,
  eq,
  exists,
  inArray,
  isNotNull,
  isNull,
  lt,
  or,
  type SQL,
} from "drizzle-orm";
import { alias, type AnyPgColumn } from "drizzle-orm/pg-core";
import type { FeedRepository } from "~/core/ports/feed";
import { recognitionFilter } from "~/domain/feed";
import { categories } from "../category/model";
import type { Database } from "../client";
import { pointsLedger } from "../points/model";
import { proofPhotos, proofReports, proofs } from "../proof/model";
import { loadEarnedBadges } from "../recognition/earned";
import { recognitions } from "../recognition/model";
import { tasks } from "../task/model";
import { users } from "../user/model";
import { proofComments, proofLikes } from "./model";
import { loadBadgesByLabel } from "../recognition/catalog";

type FeedQuery = Parameters<FeedRepository["listFeed"]>[0];

export function createFeedRepository(db: Database): FeedRepository {
  return {
    async listFeed(query) {
      const { categoryId, limit } = query;
      const onlyRecognitions = categoryId === recognitionFilter;

      const [proofPosts, recognitionPosts] = await Promise.all([
        onlyRecognitions ? [] : listProofPosts(db, query),
        categoryId && !onlyRecognitions ? [] : listRecognitionPosts(db, query),
      ]);

      const combined = [...proofPosts, ...recognitionPosts].sort(
        (a, b) =>
          b.approvedAt.getTime() - a.approvedAt.getTime() || b.proofId.localeCompare(a.proofId),
      );

      const hasMore = combined.length > limit;

      const earned = await loadEarnedBadges(db, [
        ...new Set(combined.slice(0, limit).map(({ user }) => user.id)),
      ]);

      const page = combined.slice(0, limit).map((entry) => ({
        ...entry,
        authorBadges: earned.get(entry.user.id) ?? [],
      }));

      const last = page.at(-1);

      return {
        entries: page,
        nextCursor:
          hasMore && last
            ? {
                approvedAt: last.approvedAt,
                proofId: last.proofId,
              }
            : null,
      };
    },
  };
}

async function listProofPosts(
  db: Database,
  {
    cursor,
    limit,
    categoryId,
    authorId,
    postId,
    includeExcludedAuthor,
    includeHidden,
    viewerId,
  }: FeedQuery,
) {
  const proofConditions = [eq(proofs.status, "approved"), isNotNull(proofs.reviewedAt)];

  if (!includeHidden) {
    proofConditions.push(isNull(proofs.hiddenAt), eq(tasks.showOnFeed, true));
  }

  const reversal = alias(pointsLedger, "reversal");

  if (!includeExcludedAuthor) {
    proofConditions.push(eq(users.excluded, false));
  }

  if (categoryId) {
    proofConditions.push(eq(tasks.categoryId, categoryId));
  }

  if (authorId) {
    proofConditions.push(eq(proofs.userId, authorId));
  }

  if (postId) {
    proofConditions.push(eq(proofs.id, postId));
  }

  proofConditions.push(...olderThan(cursor, proofs.reviewedAt, proofs.id));

  const proofRows = await db
    .select({
      proofId: proofs.id,
      reviewedAt: proofs.reviewedAt,
      taskTitle: tasks.title,
      textAnswer: proofs.textAnswer,
      textMarkdown: proofs.textMarkdown,
      points: pointsLedger.points,
      taskRemovedAt: tasks.removedAt,
      reversalId: reversal.id,
      hiddenAt: proofs.hiddenAt,
      showOnFeed: tasks.showOnFeed,
      categoryName: categories.name,
      userId: users.id,
      displayName: users.displayName,
      likeCount: db.$count(proofLikes, eq(proofLikes.proofId, proofs.id)),
      commentCount: db.$count(
        proofComments,
        and(eq(proofComments.proofId, proofs.id), isNull(proofComments.deletedAt)),
      ),
      ...(viewerId
        ? {
            likedByUser: exists(
              db
                .select({ id: proofLikes.id })
                .from(proofLikes)
                .where(and(eq(proofLikes.proofId, proofs.id), eq(proofLikes.userId, viewerId))),
            ),
            reportedByUser: exists(
              db
                .select({ id: proofReports.id })
                .from(proofReports)
                .where(
                  and(eq(proofReports.proofId, proofs.id), eq(proofReports.reporterId, viewerId)),
                ),
            ),
          }
        : {}),
    })
    .from(proofs)
    .innerJoin(tasks, eq(tasks.id, proofs.taskId))
    .innerJoin(categories, eq(categories.id, tasks.categoryId))
    .innerJoin(users, eq(users.id, proofs.userId))
    .leftJoin(
      pointsLedger,
      and(eq(pointsLedger.proofId, proofs.id), isNull(pointsLedger.reversalOf)),
    )
    .leftJoin(reversal, eq(reversal.reversalOf, pointsLedger.id))
    .where(and(...proofConditions))
    .orderBy(desc(proofs.reviewedAt), desc(proofs.id))
    .limit(limit + 1);

  const photosByProof = await loadPhotos(
    db,
    proofRows.map(({ proofId }) => proofId),
  );

  return proofRows.flatMap((row) =>
    row.reviewedAt === null
      ? []
      : [
          {
            kind: "proof" as const,
            proofId: row.proofId,
            taskTitle: row.taskTitle,
            textAnswer: row.textAnswer,
            textMarkdown: row.textMarkdown,
            categoryName: row.categoryName,
            points: row.points ?? 0,
            taskRemoved: row.taskRemovedAt !== null,
            pointsReversed: row.reversalId !== null && (row.points ?? 0) > 0,
            offFeed: offFeed(row),
            user: {
              id: row.userId,
              displayName: row.displayName,
            },
            approvedAt: row.reviewedAt,
            likeCount: row.likeCount,
            commentCount: row.commentCount,
            likedByUser: Boolean(row.likedByUser),
            reportedByUser: "reportedByUser" in row && Boolean(row.reportedByUser),
            photoIds: (photosByProof.get(row.proofId) ?? []).map(({ id }) => id),
          },
        ],
  );
}

async function listRecognitionPosts(
  db: Database,
  { cursor, limit, authorId, postId, includeExcludedAuthor, includeHidden, viewerId }: FeedQuery,
) {
  const recipient = alias(users, "recognition_recipient");
  const reviewer = alias(users, "recognition_reviewer");
  const recognitionConditions = [isNull(recognitions.revokedAt)];

  if (!includeExcludedAuthor) {
    recognitionConditions.push(eq(recipient.excluded, false));
  }

  if (!includeHidden) {
    recognitionConditions.push(isNull(recognitions.hiddenAt));
  }

  if (authorId) {
    recognitionConditions.push(eq(recipient.id, authorId));
  }

  if (postId) {
    recognitionConditions.push(eq(recognitions.id, postId));
  }

  recognitionConditions.push(...olderThan(cursor, recognitions.createdAt, recognitions.id));

  const recognitionRows = await db
    .select({
      id: recognitions.id,
      createdAt: recognitions.createdAt,
      hiddenAt: recognitions.hiddenAt,
      description: recognitions.description,
      descriptionMarkdown: recognitions.descriptionMarkdown,
      points: recognitions.points,
      badges: recognitions.badges,
      links: recognitions.links,
      recipientId: recipient.id,
      recipientName: recipient.displayName,
      reviewerId: reviewer.id,
      reviewerName: reviewer.displayName,
      likeCount: db.$count(proofLikes, eq(proofLikes.recognitionId, recognitions.id)),
      commentCount: db.$count(
        proofComments,
        and(eq(proofComments.recognitionId, recognitions.id), isNull(proofComments.deletedAt)),
      ),
      ...(viewerId
        ? {
            likedByUser: exists(
              db
                .select({ id: proofLikes.id })
                .from(proofLikes)
                .where(
                  and(
                    eq(proofLikes.recognitionId, recognitions.id),
                    eq(proofLikes.userId, viewerId),
                  ),
                ),
            ),
          }
        : {}),
    })
    .from(recognitions)
    .innerJoin(recipient, eq(recipient.id, recognitions.recipientId))
    .innerJoin(reviewer, eq(reviewer.id, recognitions.reviewerId))
    .where(and(...recognitionConditions))
    .orderBy(desc(recognitions.createdAt), desc(recognitions.id))
    .limit(limit + 1);

  const badgesByLabel = await loadBadgesByLabel(
    db,
    recognitionRows.flatMap(({ badges }) => badges),
  );

  return recognitionRows.map((row) => ({
    kind: "recognition" as const,
    proofId: row.id,
    taskTitle: "Contribution recognition",
    textAnswer: null,
    textMarkdown: row.descriptionMarkdown,
    categoryName: "Recognition",
    points: row.points,
    taskRemoved: false,
    pointsReversed: false,
    offFeed: row.hiddenAt === null ? null : ("removed" as const),
    user: {
      id: row.recipientId,
      displayName: row.recipientName,
    },
    approvedAt: row.createdAt,
    likeCount: row.likeCount,
    commentCount: row.commentCount,
    likedByUser: "likedByUser" in row && Boolean(row.likedByUser),
    reportedByUser: false,
    photoIds: [],
    recognitionDescription: row.description,
    reviewer: {
      id: row.reviewerId,
      displayName: row.reviewerName,
    },
    badges: row.badges.flatMap((label) => {
      const badge = badgesByLabel.get(label);

      return badge ? [badge] : [];
    }),
    achievementLinks: row.links,
  }));
}

async function loadPhotos(db: Database, proofIds: Array<string>) {
  if (proofIds.length === 0) {
    return new Map<string, Array<{ id: string }>>();
  }

  const rows = await db
    .select({
      id: proofPhotos.id,
      proofId: proofPhotos.proofId,
    })
    .from(proofPhotos)
    .where(inArray(proofPhotos.proofId, proofIds))
    .orderBy(asc(proofPhotos.uploadedAt), asc(proofPhotos.id));

  return Map.groupBy(rows, ({ proofId }) => proofId);
}

function offFeed(row: { hiddenAt: Date | null; showOnFeed: boolean }): "removed" | "task" | null {
  if (row.hiddenAt !== null) {
    return "removed";
  }

  return row.showOnFeed ? null : "task";
}

function olderThan(cursor: FeedQuery["cursor"], time: AnyPgColumn, id: AnyPgColumn): Array<SQL> {
  if (!cursor) {
    return [];
  }

  const older = or(
    lt(time, cursor.approvedAt),
    and(eq(time, cursor.approvedAt), lt(id, cursor.proofId)),
  );

  return older ? [older] : [];
}
