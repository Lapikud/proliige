import { and, asc, count, desc, eq, gte, isNull, sql, sum } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import type { LeaderboardRepository } from "~/core/ports/leaderboard";
import type { PointsAward } from "~/domain/points";
import { isOnFeed } from "~/domain/proof";
import type { Database } from "../client";
import { proofs } from "../proof/model";
import { recognitions } from "../recognition/model";
import { tasks } from "../task/model";
import { users } from "../user/model";
import { pointsLedger } from "./model";

export function createLeaderboardRepository(db: Database): LeaderboardRepository {
  return {
    async leaderboard({ limit = 100, since = null } = {}) {
      const totalPoints = sum(pointsLedger.points).mapWith(Number);

      const rows = await db
        .select({
          totalPoints,
          id: users.id,
          displayName: users.displayName,
          approvedProofs: count(
            sql`case when ${pointsLedger.reversalOf} is null and ${proofs.status} = 'approved' then 1 end`,
          ),
        })
        .from(pointsLedger)
        .innerJoin(users, eq(users.id, pointsLedger.userId))
        .leftJoin(proofs, eq(proofs.id, pointsLedger.proofId))
        .where(
          since === null
            ? eq(users.excluded, false)
            : and(eq(users.excluded, false), gte(pointsLedger.awardedAt, since)),
        )
        .groupBy(users.id, users.displayName)
        .orderBy(desc(totalPoints), asc(users.displayName))
        .limit(limit);

      return rows.map((row) => ({
        user: {
          id: row.id,
          displayName: row.displayName,
        },
        totalPoints: row.totalPoints,
        approvedProofs: row.approvedProofs,
      }));
    },

    async listAwards(userId) {
      const reversal = alias(pointsLedger, "reversal");
      const proofReviewer = alias(users, "proof_reviewer");
      const recognitionReviewer = alias(users, "recognition_reviewer");
      const revoker = alias(users, "recognition_revoker");

      const rows = await db
        .select({
          id: pointsLedger.id,
          points: pointsLedger.points,
          awardedAt: pointsLedger.awardedAt,
          reversedAt: reversal.createdAt,
          proof: proofs,
          task: tasks,
          proofReviewerName: proofReviewer.displayName,
          recognition: recognitions,
          recognitionReviewerName: recognitionReviewer.displayName,
          takenBackByName: revoker.displayName,
        })
        .from(pointsLedger)
        .leftJoin(reversal, eq(reversal.reversalOf, pointsLedger.id))
        .leftJoin(proofs, eq(proofs.id, pointsLedger.proofId))
        .leftJoin(tasks, eq(tasks.id, proofs.taskId))
        .leftJoin(proofReviewer, eq(proofReviewer.id, proofs.reviewedBy))
        .leftJoin(recognitions, eq(recognitions.id, pointsLedger.recognitionId))
        .leftJoin(recognitionReviewer, eq(recognitionReviewer.id, recognitions.reviewerId))
        .leftJoin(revoker, eq(revoker.id, recognitions.revokedBy))
        .where(and(eq(pointsLedger.userId, userId), isNull(pointsLedger.reversalOf)))
        .orderBy(desc(pointsLedger.awardedAt), desc(pointsLedger.id));

      return rows.flatMap((row): Array<PointsAward> => {
        const award = {
          id: row.id,
          points: row.points,
          awardedAt: row.awardedAt,
          reversedAt: row.reversedAt,
        };

        if (row.recognition !== null) {
          return [
            {
              ...award,
              kind: "recognition",
              awardedByName: row.recognitionReviewerName,
              offFeed: row.recognition.hiddenAt !== null,
              recognitionId: row.recognition.id,
              takenBackByName: row.takenBackByName,
              description: row.recognition.description,
              descriptionMarkdown: row.recognition.descriptionMarkdown,
              badgeLabels: row.recognition.badges,
              links: row.recognition.links,
            },
          ];
        }

        if (row.proof !== null && row.task !== null) {
          return [
            {
              ...award,
              kind: "proof",
              awardedByName: row.proof.status === "approved" ? row.proofReviewerName : null,
              offFeed: !isOnFeed(row.proof, row.task),
              proofId: row.proof.id,
              taskTitle: row.task.title,
            },
          ];
        }

        return [];
      });
    },
  };
}
