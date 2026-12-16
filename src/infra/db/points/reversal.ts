import { and, isNull, type SQL } from "drizzle-orm";
import type { Database } from "../client";
import { pointsLedger } from "./model";

export async function reverseCredits(
  tx: Pick<Database, "insert" | "select">,
  which: SQL,
  now: Date,
): Promise<void> {
  const credits = await tx
    .select()
    .from(pointsLedger)
    .where(and(which, isNull(pointsLedger.reversalOf)));

  if (credits.length === 0) {
    return;
  }

  await tx
    .insert(pointsLedger)
    .values(
      credits.map((credit) => ({
        userId: credit.userId,
        proofId: credit.proofId,
        recognitionId: credit.recognitionId,
        points: -credit.points,
        awardedAt: credit.awardedAt,
        createdAt: now,
        reversalOf: credit.id,
      })),
    )
    .onConflictDoNothing();
}
