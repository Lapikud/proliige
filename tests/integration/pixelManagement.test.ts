import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { createLeaderboardService } from "~/core/services/leaderboard";
import { createRecognitionService } from "~/core/services/recognition";
import { createUserService } from "~/core/services/user";
import type { User } from "~/domain/user";
import { createCategoryRepository } from "~/infra/db/category/repo";
import { createLeaderboardRepository } from "~/infra/db/points/repo";
import { createProofRepository } from "~/infra/db/proof/repo";
import { createRecognitionRepository } from "~/infra/db/recognition/repo";
import { createTaskRepository } from "~/infra/db/task/repo";
import { createUserRepository } from "~/infra/db/user/repo";
import { connect, seedUsers, truncateAll } from "./helpers";

const floorTask = "Mop the floor";

const { client, db } = connect();
const users = createUserRepository(db);
const tasks = createTaskRepository(db);
const proofs = createProofRepository(db);
const clock = { now: () => new Date() };
const userService = createUserService({ users });

const leaderboardService = createLeaderboardService({
  leaderboard: createLeaderboardRepository(db),
});

const recognitionService = createRecognitionService({
  recognitions: createRecognitionRepository(db, ["pixels"]),
  clock,
});

afterAll(async () => client.end());
beforeEach(async () => truncateAll(db));

async function seed() {
  const people = await seedUsers(users);

  const category = await createCategoryRepository(db).create({
    name: "Room",
    slug: "room",
  });

  const submit = async (pixel: User, title: string, points: number) => {
    const task = await tasks.create({
      title,
      points,
      description: "",
      categoryId: category.id,
      policy: "one_per_user",
      cooldownSeconds: null,
      photoRequired: false,
      photoInstructions: null,
      textRequired: false,
    });

    return proofs.createPendingProof({
      taskId: task.id,
      userId: pixel.id,
      photos: [],
      now: clock.now(),
    });
  };

  const approve = async (pixel: User, title: string, points: number) => {
    const proof = await submit(pixel, title, points);

    await proofs.approve({
      proofId: proof.id,
      reviewerId: people.admin.id,
      now: clock.now(),
    });

    return proof;
  };

  const recognize = (pixel: User, description: string, points: number) =>
    recognitionService.publish(people.admin, {
      description,
      points,
      recipientIds: [pixel.id],
      badgeIds: [],
      links: [],
    });

  return {
    ...people,
    submit,
    approve,
    recognize,
  };
}

describe("listing pixels", () => {
  it("shows every pixel with their standing, including excluded and pointless ones", async () => {
    const { admin, alice, bob, approve, submit, recognize } = await seed();

    await approve(alice, floorTask, 20);
    await submit(alice, "Water the plants", 5);
    await recognize(alice, "Ran the workshop", 30);
    await userService.setExcluded(admin, alice.id, true);

    const pixels = await userService.listPixels(admin);

    expect(pixels).toMatchObject([
      {
        id: alice.id,
        excluded: true,
        totalPoints: 50,
        approvedProofs: 1,
        pendingProofs: 1,
        lastAward: "Ran the workshop",
      },
      {
        id: bob.id,
        excluded: false,
        totalPoints: 0,
        approvedProofs: 0,
        pendingProofs: 0,
        lastUpdatedAt: null,
        lastAward: null,
      },
    ]);
  });

  it("names the newest task that still counts after a later one is taken back", async () => {
    const { admin, alice, approve } = await seed();

    await approve(alice, floorTask, 20);
    const before = await userService.listPixels(admin);
    const mistake = await approve(alice, "Water the plants", 5);

    await proofs.unapprove({
      proofId: mistake.id,
      reviewerId: admin.id,
      reason: "Wrong photo",
      now: clock.now(),
    });

    const after = await userService.listPixels(admin);

    expect(after[0]).toMatchObject({
      totalPoints: 20,
      lastAward: floorTask,
    });

    expect(after[0]?.lastUpdatedAt?.getTime()).toBeGreaterThan(
      before[0]?.lastUpdatedAt?.getTime() ?? Infinity,
    );
  });

  it("leaves out a pixel who is also an admin", async () => {
    const { admin } = await seed();

    const both = await users.upsertFromIdentity({
      ipaUniqueId: "ipa-both",
      uid: "both",
      displayName: "Both",
      groups: ["pixels", "team_juhatus"],
    });

    const pixels = await userService.listPixels(admin);

    expect(pixels.map(({ id }) => id)).not.toContain(both.id);
  });

  it("refuses pixels and visitors", async () => {
    const { alice } = await seed();

    await expect(userService.listPixels(alice)).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(userService.listPixels(null)).rejects.toMatchObject({ code: "UNAUTHENTICATED" });

    await expect(leaderboardService.listAwards(alice, alice.id)).rejects.toMatchObject({
      code: "FORBIDDEN",
    });
  });
});

describe("listing a pixel's awards", () => {
  it("adds up to the leaderboard total after every way points can be taken back", async () => {
    const { admin, alice, bob, approve, recognize } = await seed();
    const kept = await approve(alice, "Kept", 20);
    const unapproved = await approve(alice, "Unapproved", 7);
    const undone = await approve(alice, "Undone", 11);
    const removed = await approve(alice, "Removed", 13);

    await approve(bob, "Someone else", 100);
    await recognize(alice, "Kept recognition", 30);
    await recognize(alice, "Taken back", 40);

    await proofs.unapprove({
      proofId: unapproved.id,
      reviewerId: admin.id,
      reason: "Unapproved",
      now: clock.now(),
    });

    await proofs.undoApproval({
      proofId: undone.id,
      approvedSince: new Date(0),
    });

    await tasks.removeWithHistory({
      taskId: removed.taskId,
      removedBy: admin.id,
      now: clock.now(),
    });

    const before = await leaderboardService.listAwards(admin, alice.id);

    const takenBack = before.find(
      (award) => award.kind === "recognition" && award.description === "Taken back",
    );

    if (takenBack?.kind !== "recognition") {
      throw new Error("The recognition is missing.");
    }

    await recognitionService.takeBack(admin, takenBack.recognitionId);

    const awards = await leaderboardService.listAwards(admin, alice.id);
    const standing = awards.filter((award) => award.reversedAt === null);
    const ranking = await leaderboardService.listLeaderboard(admin);

    expect(awards).toHaveLength(5);
    expect(standing.map(({ points }) => points).toSorted((a, b) => a - b)).toEqual([20, 30]);

    expect(standing.reduce((sum, { points }) => sum + points, 0)).toBe(
      ranking.find(({ user }) => user.id === alice.id)?.totalPoints,
    );

    expect(
      awards.find((award) => award.kind === "proof" && award.proofId === kept.id),
    ).toMatchObject({
      taskTitle: "Kept",
      awardedByName: "Boss",
      offFeed: false,
    });

    expect(
      awards.find((award) => award.kind === "proof" && award.proofId === unapproved.id),
    ).toMatchObject({
      awardedByName: null,
      offFeed: true,
    });

    expect(
      awards.find(
        (award) => award.kind === "recognition" && award.recognitionId === takenBack.recognitionId,
      ),
    ).toMatchObject({ takenBackByName: "Boss" });
  });
});
