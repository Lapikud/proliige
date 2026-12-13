import { and, asc, count, desc, eq, exists, inArray, isNotNull, isNull } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import type { ProofRepository, ProofWithContext } from "~/core/ports/proof";
import { standingOf } from "~/domain/completionPolicy";
import { notFound } from "~/domain/errors";
import type { ProofFilters, ProofReport } from "~/domain/proof";
import type { PublicUserView } from "~/domain/user";
import { categories } from "../category/model";
import type { Database } from "../client";
import { users } from "../user/model";
import { pointsLedger } from "../points/model";
import { tasks } from "../task/model";
import { proofPhotos, proofReports, proofReviewRequests, proofs } from "./model";
import { toProof, toPhoto, type ProofRow } from "./map";

export function createProofRead(
  db: Database,
): Pick<
  ProofRepository,
  | "getStanding"
  | "findById"
  | "findForFeed"
  | "findWithContext"
  | "listPending"
  | "countReviewRequests"
  | "countPending"
  | "listReviewed"
  | "listForUser"
  | "listPhotos"
  | "listReported"
> {
  return {
    async getStanding({ taskId, userId }) {
      const [task] = await db
        .select({ id: tasks.id })
        .from(tasks)
        .where(eq(tasks.id, taskId))
        .limit(1);
      const snapshots = await db
        .select({
          userId: proofs.userId,
          status: proofs.status,
          reviewedAt: proofs.reviewedAt,
        })
        .from(proofs)
        .where(eq(proofs.taskId, taskId));

      if (!task) {
        throw notFound("That task does not exist.");
      }

      return standingOf(snapshots, userId);
    },

    async findById(id) {
      const [row] = await db.select().from(proofs).where(eq(proofs.id, id)).limit(1);

      return row === undefined ? null : toProof(row);
    },

    async findForFeed(id) {
      const [row] = await db
        .select({
          proof: proofs,
          taskShowOnFeed: tasks.showOnFeed,
        })
        .from(proofs)
        .innerJoin(tasks, eq(tasks.id, proofs.taskId))
        .where(eq(proofs.id, id))
        .limit(1);

      return row === undefined
        ? null
        : {
            proof: toProof(row.proof),
            taskShowOnFeed: row.taskShowOnFeed,
          };
    },

    async findWithContext(id) {
      const rows = await selectWithContext(db).where(eq(proofs.id, id)).limit(1);
      if (rows.length === 0) {
        return null;
      }
      const [withPhotos] = await attachDetails(db, rows);

      return withPhotos ?? null;
    },

    async listPending(filters = {}) {
      const rows = await selectWithContext(db)
        .where(and(eq(proofs.status, "pending"), proofFilterConditions(filters)))
        .orderBy(desc(proofs.submittedAt));

      return attachDetails(db, rows);
    },

    async countReviewRequests(reviewerId) {
      const [row] = await db
        .select({ value: count() })
        .from(proofReviewRequests)
        .innerJoin(proofs, eq(proofs.id, proofReviewRequests.proofId))
        .where(and(eq(proofReviewRequests.reviewerId, reviewerId), eq(proofs.status, "pending")));

      return row?.value ?? 0;
    },

    async countPending() {
      const [row] = await db
        .select({ value: count() })
        .from(proofs)
        .where(eq(proofs.status, "pending"));

      return row?.value ?? 0;
    },

    async listReviewed(limit = 100, filters = {}) {
      const rows = await selectWithContext(db)
        .where(
          and(inArray(proofs.status, ["approved", "rejected"]), proofFilterConditions(filters)),
        )
        .orderBy(desc(proofs.reviewedAt))
        .limit(limit);

      return attachDetails(db, rows);
    },

    async listForUser(userId) {
      const rows = await selectWithContext(db)
        .where(eq(proofs.userId, userId))
        .orderBy(desc(proofs.submittedAt));

      return attachDetails(db, rows);
    },

    async listReported(filters = {}) {
      const rows = await selectWithContext(db)
        .where(
          and(
            exists(
              db
                .select({ id: proofReports.id })
                .from(proofReports)
                .where(and(eq(proofReports.proofId, proofs.id), isNull(proofReports.resolvedAt))),
            ),
            proofFilterConditions(filters),
          ),
        )
        .orderBy(desc(proofs.reviewedAt));

      return attachDetails(db, rows);
    },

    async listPhotos(proofId) {
      const rows = await db.select().from(proofPhotos).where(eq(proofPhotos.proofId, proofId));

      return rows.map(toPhoto);
    },
  };
}

const reviewer = alias(users, "reviewer");
const remover = alias(users, "task_remover");
const reversal = alias(pointsLedger, "reversal");

function proofFilterConditions({ categoryId, policy, ownTask }: ProofFilters) {
  const origin = ownTask ? isNotNull(tasks.createdBy) : isNull(tasks.createdBy);

  return and(
    categoryId === undefined ? undefined : eq(tasks.categoryId, categoryId),
    policy === undefined ? undefined : eq(proofs.policy, policy),
    ownTask === undefined ? undefined : origin,
  );
}

function selectWithContext(db: Database) {
  return db
    .select({
      proof: proofs,
      taskTitle: tasks.title,
      proofPolicy: proofs.policy,
      taskDescription: tasks.description,
      taskCreatedBy: tasks.createdBy,
      taskShowOnFeed: tasks.showOnFeed,
      categoryId: tasks.categoryId,
      ledgerPoints: pointsLedger.points,
      taskPoints: tasks.points,
      taskRemoved: tasks.removedAt,
      taskRemovedByName: remover.displayName,
      pointsAwardedAt: pointsLedger.awardedAt,
      pointsReversedAt: reversal.createdAt,
      reversalId: reversal.id,
      categoryName: categories.name,
      userDisplayName: users.displayName,
      reviewedByName: reviewer.displayName,
    })
    .from(proofs)
    .innerJoin(tasks, eq(tasks.id, proofs.taskId))
    .innerJoin(categories, eq(categories.id, tasks.categoryId))
    .innerJoin(users, eq(users.id, proofs.userId))
    .leftJoin(reviewer, eq(reviewer.id, proofs.reviewedBy))
    .leftJoin(remover, eq(remover.id, tasks.removedBy))
    .leftJoin(
      pointsLedger,
      and(eq(pointsLedger.proofId, proofs.id), isNull(pointsLedger.reversalOf)),
    )
    .leftJoin(reversal, eq(reversal.reversalOf, pointsLedger.id));
}

interface ContextRow {
  proof: ProofRow;
  taskTitle: string;
  proofPolicy: ProofRow["policy"];
  taskDescription: string;
  taskCreatedBy: string | null;
  taskShowOnFeed: boolean;
  categoryId: string;
  ledgerPoints: number | null;
  taskPoints: number;
  taskRemoved: Date | null;
  taskRemovedByName: string | null;
  pointsAwardedAt: Date | null;
  pointsReversedAt: Date | null;
  reversalId: string | null;
  categoryName: string;
  userDisplayName: string;
  reviewedByName: string | null;
}

async function attachDetails(
  db: Database,
  rows: Array<ContextRow>,
): Promise<Array<ProofWithContext>> {
  if (rows.length === 0) {
    return [];
  }
  const ids = rows.map((r) => r.proof.id);
  const photoRows = await db.select().from(proofPhotos).where(inArray(proofPhotos.proofId, ids));

  const requestRows = await db
    .select({
      proofId: proofReviewRequests.proofId,
      id: users.id,
      displayName: users.displayName,
    })
    .from(proofReviewRequests)
    .innerJoin(users, eq(users.id, proofReviewRequests.reviewerId))
    .where(inArray(proofReviewRequests.proofId, ids))
    .orderBy(asc(users.displayName));

  const reportRows = await db
    .select({
      proofId: proofReports.proofId,
      reason: proofReports.reason,
      createdAt: proofReports.createdAt,
      reporterId: users.id,
      reporterName: users.displayName,
    })
    .from(proofReports)
    .innerJoin(users, eq(users.id, proofReports.reporterId))
    .where(and(inArray(proofReports.proofId, ids), isNull(proofReports.resolvedAt)))
    .orderBy(asc(proofReports.createdAt));

  const byProof = groupBy(photoRows.map((row) => [row.proofId, toPhoto(row)] as const));
  const reviewersByProof = groupBy<PublicUserView>(
    requestRows.map(
      ({ proofId, id, displayName }) =>
        [
          proofId,
          {
            id,
            displayName,
          },
        ] as const,
    ),
  );
  const reportsByProof = groupBy<ProofReport>(
    reportRows.map(
      ({ proofId, reason, createdAt, reporterId, reporterName }) =>
        [
          proofId,
          {
            reporter: {
              id: reporterId,
              displayName: reporterName,
            },
            reason,
            createdAt,
          },
        ] as const,
    ),
  );

  return rows.map((row) => ({
    proof: toProof(row.proof),
    taskTitle: row.taskTitle,
    proofPolicy: row.proofPolicy,
    taskDescription: row.taskDescription,
    ownTask: row.taskCreatedBy !== null,
    categoryId: row.categoryId,
    taskPoints: row.ledgerPoints ?? row.taskPoints,
    taskRemoved: row.taskRemoved !== null,
    taskRemovedAt: row.taskRemoved,
    taskRemovedByName: row.taskRemovedByName,
    pointsReversed: row.reversalId !== null && (row.ledgerPoints ?? 0) > 0,
    pointsAwardedAt: row.pointsAwardedAt,
    pointsReversedAt: row.pointsReversedAt,
    categoryName: row.categoryName,
    userDisplayName: row.userDisplayName,
    photos: byProof.get(row.proof.id) ?? [],
    requestedReviewers: reviewersByProof.get(row.proof.id) ?? [],
    reviewedByName: row.reviewedByName,
    taskShowOnFeed: row.taskShowOnFeed,
    openReports: reportsByProof.get(row.proof.id) ?? [],
  }));
}

function groupBy<T>(pairs: ReadonlyArray<readonly [string, T]>): Map<string, Array<T>> {
  const grouped = new Map<string, Array<T>>();
  for (const [key, value] of pairs) {
    const list = grouped.get(key) ?? [];
    list.push(value);
    grouped.set(key, list);
  }

  return grouped;
}
