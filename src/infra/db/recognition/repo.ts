import { and, arrayOverlaps, eq, inArray, isNull } from "drizzle-orm";
import type { RecognitionRepository } from "~/core/ports/recognition";
import { conflict, notFound } from "~/domain/errors";
import type { Database } from "../client";
import { pointsLedger } from "../points/model";
import { users } from "../user/model";
import { recognitionBadges, badgeColumns } from "./badgeModel";
import { recognitions } from "./model";
import { createRecognitionRead } from "./read";
import { reverseCredits } from "../points/reversal";
import { hiddenValues } from "../hidden";

export function createRecognitionRepository(
  db: Database,
  memberGroups: ReadonlyArray<string>,
): RecognitionRepository {
  const eligible = and(
    eq(users.excluded, false),
    arrayOverlaps(users.freeipaGroups, [...memberGroups]),
  );

  return {
    ...createRecognitionRead(db, eligible),

    async createBadge({ label, imageUrl, createdBy, now }) {
      const [badge] = await db
        .insert(recognitionBadges)
        .values({
          label,
          imageUrl,
          createdBy,
          labelKey: label.toLowerCase(),
          createdAt: now,
        })
        .onConflictDoNothing()
        .returning(badgeColumns);

      if (!badge) {
        throw conflict("A badge with that name already exists.");
      }

      return badge;
    },

    async publish({
      recipientIds,
      reviewerId,
      description,
      descriptionMarkdown = false,
      points,
      badgeIds,
      links,
      now,
    }) {
      await db.transaction(async (tx) => {
        const selectedBadges = await badgeLabels(tx, badgeIds);

        if (recipientIds.length === 0) {
          return;
        }

        const recipients = await tx
          .select({ id: users.id })
          .from(users)
          .where(and(inArray(users.id, [...recipientIds]), eligible))
          .orderBy(users.id)
          .for("share");

        if (recipients.length !== new Set(recipientIds).size) {
          throw conflict("That member is not eligible to receive recognition.");
        }

        const inserted = await tx
          .insert(recognitions)
          .values(
            recipientIds.map((recipientId) => ({
              recipientId,
              reviewerId,
              description,
              descriptionMarkdown,
              points,
              badges: selectedBadges,
              links: [...links],
              createdAt: now,
            })),
          )
          .returning({
            id: recognitions.id,
            recipientId: recognitions.recipientId,
          });

        if (inserted.length !== recipientIds.length) {
          throw new Error("Recognition insert returned fewer rows than expected.");
        }

        await tx.insert(pointsLedger).values(
          inserted.map(({ id, recipientId }) => ({
            points,
            userId: recipientId,
            recognitionId: id,
            awardedAt: now,
            createdAt: now,
          })),
        );
      });
    },

    async update({ id, description, descriptionMarkdown = false, badgeIds, links }) {
      await db.transaction(async (tx) => {
        const badges = await badgeLabels(tx, badgeIds);

        const [updated] = await tx
          .update(recognitions)
          .set({
            description,
            descriptionMarkdown,
            badges,
            links: [...links],
          })
          .where(isStanding(id))
          .returning({ id: recognitions.id });

        checkStanding(updated);
      });
    },

    async setHidden({ id, hidden, hiddenBy, now }) {
      const [updated] = await db
        .update(recognitions)
        .set(
          hiddenValues({
            hidden,
            hiddenBy,
            now,
          }),
        )
        .where(isStanding(id))
        .returning({ id: recognitions.id });

      checkStanding(updated);
    },

    async revoke({ id, revokedBy, now }) {
      return db.transaction(async (tx) => {
        const [revoked] = await tx
          .update(recognitions)
          .set({
            revokedAt: now,
            revokedBy,
          })
          .where(isStanding(id))
          .returning({ id: recognitions.id });

        if (!revoked) {
          const [existing] = await tx
            .select({ id: recognitions.id })
            .from(recognitions)
            .where(eq(recognitions.id, id))
            .limit(1);

          if (!existing) {
            throw notFound("That recognition does not exist.");
          }

          return { alreadyRevoked: true };
        }

        await reverseCredits(tx, eq(pointsLedger.recognitionId, id), now);

        return { alreadyRevoked: false };
      });
    },
  };
}

async function badgeLabels(
  tx: Pick<Database, "select">,
  badgeIds: ReadonlyArray<string>,
): Promise<Array<string>> {
  if (badgeIds.length === 0) {
    return [];
  }

  const rows = await tx
    .select({ label: recognitionBadges.label })
    .from(recognitionBadges)
    .where(inArray(recognitionBadges.id, [...badgeIds]));

  if (rows.length !== badgeIds.length) {
    throw conflict("One or more selected badges no longer exist.");
  }

  return rows.map(({ label }) => label);
}

const isStanding = (id: string) => and(eq(recognitions.id, id), isNull(recognitions.revokedAt));

function checkStanding(updated: object | undefined): void {
  if (updated === undefined) {
    throw notFound("That recognition does not exist or was taken back.");
  }
}
