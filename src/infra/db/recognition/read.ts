import { eq, type SQL } from "drizzle-orm";
import type { RecognitionRepository } from "~/core/ports/recognition";
import type { Database } from "../client";
import { users, publicUserColumns } from "../user/model";
import { recognitionBadges, badgeColumns } from "./badgeModel";
import { loadEarnedBadges } from "./earned";
import { recognitions } from "./model";

type RecognitionRead = Pick<
  RecognitionRepository,
  "listEligibleRecipients" | "findById" | "listBadges" | "listEarnedBadges"
>;

export function createRecognitionRead(db: Database, eligible: SQL | undefined): RecognitionRead {
  return {
    async listEligibleRecipients() {
      return db.select(publicUserColumns).from(users).where(eligible).orderBy(users.displayName);
    },

    async findById(id) {
      const [row] = await db
        .select({
          id: recognitions.id,
          recipientId: recognitions.recipientId,
          hiddenAt: recognitions.hiddenAt,
          revokedAt: recognitions.revokedAt,
        })
        .from(recognitions)
        .where(eq(recognitions.id, id))
        .limit(1);

      return row ?? null;
    },

    async listBadges() {
      return db.select(badgeColumns).from(recognitionBadges).orderBy(recognitionBadges.label);
    },

    async listEarnedBadges(userId) {
      const badges = await loadEarnedBadges(db, [userId]);

      return badges.get(userId) ?? [];
    },
  };
}
