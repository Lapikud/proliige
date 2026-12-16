import { and, asc, inArray, isNull } from "drizzle-orm";
import type { EarnedBadge } from "~/domain/feed";
import type { Database } from "../client";
import { recognitions } from "./model";
import { loadBadgesByLabel } from "./catalog";

export async function loadEarnedBadges(
  db: Database,
  userIds: ReadonlyArray<string>,
): Promise<Map<string, Array<EarnedBadge>>> {
  const byUser = new Map<string, Array<EarnedBadge>>();

  if (userIds.length === 0) {
    return byUser;
  }

  const rows = await db
    .select({
      recipientId: recognitions.recipientId,
      badges: recognitions.badges,
    })
    .from(recognitions)
    .where(and(inArray(recognitions.recipientId, [...userIds]), isNull(recognitions.revokedAt)))
    .orderBy(asc(recognitions.createdAt));

  const byLabel = await loadBadgesByLabel(
    db,
    rows.flatMap(({ badges }) => badges),
  );

  for (const { recipientId, badges } of rows) {
    const earned = byUser.get(recipientId) ?? [];

    for (const label of badges) {
      const badge = byLabel.get(label);

      if (badge && !earned.some(({ id }) => id === badge.id)) {
        earned.push(badge);
      }
    }

    byUser.set(recipientId, earned);
  }

  return byUser;
}
