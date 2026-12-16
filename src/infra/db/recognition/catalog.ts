import { inArray } from "drizzle-orm";
import type { EarnedBadge } from "~/domain/feed";
import type { Database } from "../client";
import { badgeColumns, recognitionBadges } from "./badgeModel";

export async function loadBadgesByLabel(
  db: Database,
  labels: ReadonlyArray<string>,
): Promise<Map<string, EarnedBadge>> {
  if (labels.length === 0) {
    return new Map();
  }

  const badges = await db
    .select(badgeColumns)
    .from(recognitionBadges)
    .where(inArray(recognitionBadges.label, [...new Set(labels)]));

  return new Map(badges.map((badge) => [badge.label, badge]));
}
