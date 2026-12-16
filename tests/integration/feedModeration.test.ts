import { eq } from "drizzle-orm";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { createCommentService } from "~/core/services/comment";
import { createFeedService } from "~/core/services/feed";
import { createLikeService } from "~/core/services/like";
import { createPhotoService } from "~/core/services/photo";
import { createProofService } from "~/core/services/proof";
import { createCategoryRepository } from "~/infra/db/category/repo";
import { createCommentRepository } from "~/infra/db/feed/comment";
import { createLikeRepository } from "~/infra/db/feed/like";
import { createFeedRepository } from "~/infra/db/feed/repo";
import { createLeaderboardRepository } from "~/infra/db/points/repo";
import { proofs as proofTable } from "~/infra/db/proof/model";
import { createProofRepository } from "~/infra/db/proof/repo";
import { createRecognitionRepository } from "~/infra/db/recognition/repo";
import { createTaskRepository } from "~/infra/db/task/repo";
import { createUserRepository } from "~/infra/db/user/repo";
import { createMemoryObjectStorage } from "~/infra/storage/memory";
import { connect, fakeNotificationPort, seedUsers, truncateAll } from "./helpers";

const { client, db } = connect();
const users = createUserRepository(db);
const categories = createCategoryRepository(db);
const tasks = createTaskRepository(db);
const proofs = createProofRepository(db);
const leaderboard = createLeaderboardRepository(db);
const feed = createFeedService({ feed: createFeedRepository(db) });
const notifications = fakeNotificationPort();
const recognitions = createRecognitionRepository(db, ["members", "pixels"]);
const clock = { now: () => new Date() };

const photos = createPhotoService({
  storage: createMemoryObjectStorage(),
  proofs,
});

const admins = { listAdmins: () => Promise.resolve([people.admin]) };

const likes = createLikeService({
  likes: createLikeRepository(db),
  proofs,
  recognitions,
  clock,
});

const comments = createCommentService({
  comments: createCommentRepository(db),
  proofs,
  recognitions,
  notifications,
  clock,
});

let people: Awaited<ReturnType<typeof seedUsers>>;

const proofService = createProofService({
  proofs,
  tasks,
  photos,
  notifications,
  admins,
  clock,
});

afterAll(async () => {
  await client.end();
});

beforeEach(async () => {
  await truncateAll(db);
});

async function seed({
  policy = "one_per_user",
  showOnFeed = true,
}: {
  policy?: "one_per_user" | "single_winner";
  showOnFeed?: boolean;
} = {}) {
  people = await seedUsers(users);

  const category = await categories.create({
    name: "General",
    slug: "general",
  });

  const task = await tasks.create({
    policy,
    showOnFeed,
    title: "Sort the recycling",
    description: "",
    categoryId: category.id,
    points: 10,
    cooldownSeconds: null,
    photoRequired: false,
    photoInstructions: null,
    textRequired: false,
  });

  const proof = await proofService.submitProof(people.alice, {
    taskId: task.id,
    objectKeys: [],
  });

  await proofService.approveProof(people.admin, proof.id);

  return {
    ...people,
    task,
    proof,
  };
}

const feedIds = async (viewer: Parameters<typeof feed.listFeed>[0]) => {
  const viewerFeed = await feed.listFeed(viewer, { cursor: null });

  return viewerFeed.entries.map(({ proofId }) => proofId);
};

const points = async () => {
  const ranking = await leaderboard.leaderboard();

  return ranking[0]?.totalPoints ?? 0;
};

describe("removing a post from the feed", () => {
  it("hides it from everyone but admins, keeps the points, and can be undone", async () => {
    const { proof, admin, bob } = await seed();

    await proofService.setProofHidden(admin, proof.id, true);
    expect(await feedIds(bob)).toEqual([]);
    expect(await feedIds(null)).toEqual([]);
    const adminFeed = await feed.listFeed(admin, { cursor: null });
    const [shownToAdmin] = adminFeed.entries;

    expect(shownToAdmin).toMatchObject({
      proofId: proof.id,
      offFeed: "removed",
    });

    expect(await points()).toBe(10);

    await proofService.setProofHidden(admin, proof.id, false);
    expect(await feedIds(bob)).toEqual([proof.id]);
  });

  it("refuses everyone but admins", async () => {
    const { proof, alice } = await seed();

    await expect(proofService.setProofHidden(alice, proof.id, true)).rejects.toThrow();
  });

  it("stops likes and comments except from admins", async () => {
    const { proof, admin, bob } = await seed();

    await proofService.setProofHidden(admin, proof.id, true);

    await expect(likes.toggleLike(bob, proof.id)).rejects.toThrow(/not on the feed/);

    await expect(
      comments.addComment(bob, {
        proofId: proof.id,
        body: "Nice",
      }),
    ).rejects.toThrow(/not on the feed/);

    await expect(likes.toggleLike(admin, proof.id)).resolves.toBeDefined();
  });
});

describe("opening one post", () => {
  it("opens an approved proof for everyone, also when its pixel is excluded", async () => {
    const { proof, alice, bob } = await seed();

    await users.setExcluded({
      userId: alice.id,
      excluded: true,
    });

    expect(await feed.getPost(null, proof.id)).toMatchObject({ proofId: proof.id });

    expect(await feed.getPost(bob, proof.id)).toMatchObject({
      taskTitle: "Sort the recycling",
      points: 10,
    });
  });

  it("opens a recognition until it is taken back", async () => {
    const { alice, admin, bob } = await seed();

    await recognitions.publish({
      recipientIds: [alice.id],
      reviewerId: admin.id,
      description: "Ran the workshop",
      descriptionMarkdown: false,
      points: 5,
      badgeIds: [],
      links: [],
      now: clock.now(),
    });

    const bobFeed = await feed.listFeed(bob, { cursor: null });

    const recognition = bobFeed.entries.find(({ kind }) => kind === "recognition");

    const id = recognition?.proofId ?? "";

    expect(await feed.getPost(bob, id)).toMatchObject({
      recognitionDescription: "Ran the workshop",
    });

    await recognitions.revoke({
      id,
      revokedBy: admin.id,
      now: clock.now(),
    });

    await expect(feed.getPost(bob, id)).rejects.toMatchObject({ code: "NOT_FOUND" });
  });

  it("opens a post off the feed only for its pixel and admins", async () => {
    const { proof, alice, bob, admin } = await seed();

    await proofService.setProofHidden(admin, proof.id, true);

    expect(await feed.getPost(alice, proof.id)).toMatchObject({ offFeed: "removed" });
    expect(await feed.getPost(admin, proof.id)).toMatchObject({ offFeed: "removed" });

    const history = {
      cursor: null,
      authorId: alice.id,
    };

    const aliceFeed = await feed.listFeed(alice, history);

    expect(aliceFeed.entries).toMatchObject([{ offFeed: "removed" }]);
    const bobFeed = await feed.listFeed(bob, history);

    expect(bobFeed.entries).toEqual([]);
    const visitorFeed = await feed.listFeed(null, history);

    expect(visitorFeed.entries).toEqual([]);
    await expect(feed.getPost(bob, proof.id)).rejects.toMatchObject({ code: "NOT_FOUND" });
    await expect(feed.getPost(null, proof.id)).rejects.toMatchObject({ code: "NOT_FOUND" });
  });

  it("refuses an unapproved proof", async () => {
    const { proof, alice, admin } = await seed();

    await proofService.unapproveProof(admin, {
      proofId: proof.id,
      reason: null,
    });

    await expect(feed.getPost(alice, proof.id)).rejects.toMatchObject({ code: "NOT_FOUND" });
  });
});

describe("tasks kept off the feed", () => {
  it("never show their proofs, while the points still count", async () => {
    const { proof, admin, bob } = await seed({ showOnFeed: false });

    expect(await feedIds(bob)).toEqual([]);
    const adminFeed = await feed.listFeed(admin, { cursor: null });
    const [shownToAdmin] = adminFeed.entries;

    expect(shownToAdmin).toMatchObject({
      proofId: proof.id,
      offFeed: "task",
    });

    expect(await points()).toBe(10);
  });
});

describe("unapproving a post", () => {
  it("takes it off the feed, rejects the proof and takes the points back once", async () => {
    const { proof, admin, bob } = await seed();

    await proofService.unapproveProof(admin, {
      proofId: proof.id,
      reason: "Wrong task",
    });

    await proofService.unapproveProof(admin, {
      proofId: proof.id,
      reason: null,
    });

    expect(await feedIds(bob)).toEqual([]);
    const context = await proofs.findWithContext(proof.id);

    expect(context?.proof.status).toBe("rejected");
    expect(context?.proof.rejectionReason).toBe("Unapproved: Wrong task");
    expect(context?.pointsReversed).toBe(true);
    expect(await points()).toBe(0);
    const ranking = await leaderboard.leaderboard();

    expect(ranking[0]?.approvedProofs).toBe(0);
  });

  it("does not take the points back twice after the task was removed", async () => {
    const { proof, task, admin } = await seed();

    await tasks.removeWithHistory({
      taskId: task.id,
      removedBy: admin.id,
      now: new Date(),
    });

    await proofService.unapproveProof(admin, {
      proofId: proof.id,
      reason: null,
    });

    expect(await points()).toBe(0);
  });

  it("frees a first-to-complete task for the next pixel", async () => {
    const { task, proof, admin, bob } = await seed({ policy: "single_winner" });

    await proofService.unapproveProof(admin, {
      proofId: proof.id,
      reason: null,
    });

    await expect(
      proofService.submitProof(bob, {
        taskId: task.id,
        objectKeys: [],
      }),
    ).resolves.toMatchObject({ status: "pending" });
  });

  it("is refused for pixels", async () => {
    const { proof, alice } = await seed();

    await expect(
      proofService.unapproveProof(alice, {
        proofId: proof.id,
        reason: null,
      }),
    ).rejects.toThrow();
  });
});

describe("undoing an approval", () => {
  it("puts the proof back in the queue as if it was never approved", async () => {
    const { proof, admin, bob } = await seed();

    await proofService.undoApproval(admin, proof.id);

    expect(await feedIds(bob)).toEqual([]);
    const context = await proofs.findWithContext(proof.id);

    expect(context?.proof.status).toBe("pending");
    expect(context?.proof.reviewedAt).toBeNull();
    expect(await points()).toBe(0);

    expect(notifications.remove).toHaveBeenCalledWith({
      recipientUserId: proof.userId,
      proofId: proof.id,
      type: "proof_approved",
    });
  });

  it("can be approved again afterwards", async () => {
    const { proof, admin } = await seed();

    await proofService.undoApproval(admin, proof.id);
    await proofService.approveProof(admin, proof.id);

    expect(await points()).toBe(10);
  });

  it("is refused after 15 minutes", async () => {
    const { proof, admin } = await seed();

    await db
      .update(proofTable)
      .set({ reviewedAt: new Date(Date.now() - 16 * 60 * 1000) })
      .where(eq(proofTable.id, proof.id));

    await expect(proofService.undoApproval(admin, proof.id)).rejects.toThrow(/Unapprove/);
    expect(await points()).toBe(10);
  });

  it("is refused once the proof was unapproved", async () => {
    const { proof, admin } = await seed();

    await proofService.unapproveProof(admin, {
      proofId: proof.id,
      reason: null,
    });

    await expect(proofService.undoApproval(admin, proof.id)).rejects.toThrow(/Unapprove/);
  });

  it("is refused for anyone but admins", async () => {
    const { proof, alice } = await seed();

    await expect(proofService.undoApproval(alice, proof.id)).rejects.toThrow();
  });
});

describe("reporting a post", () => {
  it("tells the admins once per reporter and lists it until resolved", async () => {
    const { proof, admin, bob } = await seed();

    notifications.publishMany.mockClear();

    await proofService.reportProof(bob, {
      proofId: proof.id,
      reason: "Not real",
    });

    await proofService.reportProof(bob, {
      proofId: proof.id,
      reason: "Not real",
    });

    expect(notifications.publishMany).toHaveBeenCalledTimes(1);
    const bobFeed = await feed.listFeed(bob, { cursor: null });
    const [seenByBob] = bobFeed.entries;

    expect(seenByBob?.reportedByUser).toBe(true);
    const [reported] = await proofService.listReportedProofs(admin);

    expect(reported?.openReports).toMatchObject([
      {
        reporter: { id: bob.id },
        reason: "Not real",
      },
    ]);

    await proofService.dismissReports(admin, proof.id);
    expect(await proofService.listReportedProofs(admin)).toEqual([]);
  });

  it("resolves the reports when the post is removed", async () => {
    const { proof, admin, bob } = await seed();

    await proofService.reportProof(bob, {
      proofId: proof.id,
      reason: "Not real",
    });

    await proofService.setProofHidden(admin, proof.id, true);

    expect(await proofService.listReportedProofs(admin)).toEqual([]);
  });

  it("refuses posts that are not on the feed", async () => {
    const { proof, admin, bob } = await seed();

    await proofService.setProofHidden(admin, proof.id, true);

    await expect(
      proofService.reportProof(bob, {
        proofId: proof.id,
        reason: "Not real",
      }),
    ).rejects.toThrow(/not on the feed/);
  });

  it.each(["hide", "unapprove"] as const)(
    "does not create a report when an admin %ss the post after the visibility read",
    async (moderation) => {
      const { proof, admin, bob } = await seed();

      notifications.publishMany.mockClear();

      const staleReadService = createProofService({
        proofs: {
          ...proofs,
          findWithContext: async (id) => {
            const context = await proofs.findWithContext(id);

            if (moderation === "hide") {
              await proofService.setProofHidden(admin, id, true);
            } else {
              await proofService.unapproveProof(admin, {
                proofId: id,
                reason: null,
              });
            }

            return context;
          },
        },
        tasks,
        photos,
        notifications,
        admins,
        clock,
      });

      await expect(
        staleReadService.reportProof(bob, {
          proofId: proof.id,
          reason: "Not real",
        }),
      ).rejects.toThrow(/not on the feed/);

      expect(await proofService.listReportedProofs(admin)).toEqual([]);
      expect(notifications.publishMany).not.toHaveBeenCalled();
    },
  );

  it("needs a signed-in user", async () => {
    const { proof } = await seed();

    await expect(
      proofService.reportProof(null, {
        proofId: proof.id,
        reason: "Not real",
      }),
    ).rejects.toThrow();
  });
});
