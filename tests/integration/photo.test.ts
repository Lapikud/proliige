import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import { createProofService } from "~/core/services/proof";
import { createPhotoService } from "~/core/services/photo";
import { createMemoryObjectStorage } from "~/infra/storage/memory";
import type { User } from "~/domain/user";
import { createCategoryRepository } from "~/infra/db/category/repo";
import { createProofRepository } from "~/infra/db/proof/repo";
import { createUserRepository } from "~/infra/db/user/repo";
import { createTaskRepository } from "~/infra/db/task/repo";
import { connect, fakeNotificationPort, noAdmins, truncateAll } from "./helpers";
import { first } from "../support";

const jpeg = "image/jpeg";

const { client, db } = connect();
const users = createUserRepository(db);
const categories = createCategoryRepository(db);
const tasks = createTaskRepository(db);
const proofs = createProofRepository(db);

afterAll(async () => {
  await client.end();
});

beforeEach(async () => {
  await truncateAll(db);
});

const JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10, 0x4a, 0x46]);
const GIF = new Uint8Array([0x47, 0x49, 0x46, 0x38, 0x39, 0x61, 0x00, 0x00]);

function storageWith(objects: Record<string, Uint8Array>) {
  const storage = createMemoryObjectStorage();

  for (const [key, bytes] of Object.entries(objects)) {
    void storage.put(key, bytes, jpeg);
  }

  return storage;
}

function jpegOfSize(size: number): Uint8Array {
  const bytes = new Uint8Array(size);

  bytes.set(JPEG);

  return bytes;
}

async function seed() {
  const category = await categories.create({
    name: "General",
    slug: "general",
  });

  const alice = await users.upsertFromIdentity({
    ipaUniqueId: "ipa-alice",
    uid: "alice",
    displayName: "Alice",
    groups: ["pixels"],
  });

  const bob = await users.upsertFromIdentity({
    ipaUniqueId: "ipa-bob",
    uid: "bob",
    displayName: "Bob",
    groups: ["pixels"],
  });

  const boss = await users.upsertFromIdentity({
    ipaUniqueId: "ipa-boss",
    uid: "boss",
    displayName: "Boss",
    groups: ["team_juhatus"],
  });

  const photoTask = await tasks.create({
    title: "Sort the recycling",
    description: "",
    categoryId: category.id,
    points: 10,
    policy: "one_per_user",
    cooldownSeconds: null,
    photoRequired: true,
    photoInstructions: "Photo of the sorted bins",
    textRequired: false,
  });

  const plainTask = await tasks.create({
    title: "Attend the meeting",
    description: "",
    categoryId: category.id,
    points: 5,
    policy: "one_per_user",
    cooldownSeconds: null,
    photoRequired: false,
    photoInstructions: null,
    textRequired: false,
  });

  return {
    photoTask,
    plainTask,
    alice,
    bob,
    admin: boss,
  };
}

function services(storage: ReturnType<typeof createMemoryObjectStorage>) {
  const photos = createPhotoService({
    storage,
    proofs,
  });

  const proofService = createProofService({
    proofs,
    tasks,
    photos,
    notifications: fakeNotificationPort(),
    admins: noAdmins,
    clock: {
      now: () => new Date(),
    },
  });

  return {
    photos,
    proofService,
  };
}

describe("photos validation", () => {
  it("checks selected photos concurrently and keeps their order", async () => {
    const storage = storageWith({
      first: JPEG,
      second: JPEG,
    });

    const stat = storage.stat.bind(storage);
    const started: Array<string> = [];
    let release!: () => void;

    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });

    storage.stat = async (objectKey) => {
      started.push(objectKey);
      await gate;

      return stat(objectKey);
    };

    const photos = createPhotoService({
      storage,
      proofs,
    });

    const checking = photos.verifyPhotos(["first", "second"]);

    try {
      await vi.waitFor(() => {
        expect(started).toEqual(["first", "second"]);
      });
    } finally {
      release();
    }

    const checked = await checking;

    expect(checked.map(({ objectKey }) => objectKey)).toEqual(["first", "second"]);
  });

  it("accepts a real JPEG and records the sniffed content type", async () => {
    const { photoTask, alice } = await seed();
    const key = `photos/${alice.id}/draft/photo.jpg`;
    const storage = storageWith({ [key]: JPEG });
    const { proofService } = services(storage);

    const proof = await proofService.submitProof(alice, {
      taskId: photoTask.id,
      objectKeys: [key],
    });

    const photoRow = first(await proofs.listPhotos(proof.id));

    expect(photoRow.contentType).toBe(jpeg);
  });

  it("rejects a disallowed format even when the upload submitted image/jpeg", async () => {
    const { photoTask, alice } = await seed();
    const key = `photos/${alice.id}/draft/sneaky.jpg`;

    const storage = storageWith({ [key]: GIF });
    const { proofService } = services(storage);

    await expect(
      proofService.submitProof(alice, {
        taskId: photoTask.id,
        objectKeys: [key],
      }),
    ).rejects.toThrow(/JPEG, PNG, and WebP/i);

    expect(storage.has(key)).toBe(false);
    expect(await proofs.listForUser(alice.id)).toEqual([]);
  });

  it("rejects an photo over the configured size limit", async () => {
    const { photoTask, alice } = await seed();
    const key = `photos/${alice.id}/draft/huge.jpg`;
    const storage = storageWith({ [key]: jpegOfSize(5 * 1024 * 1024 + 1) });
    const { proofService } = services(storage);

    await expect(
      proofService.submitProof(alice, {
        taskId: photoTask.id,
        objectKeys: [key],
      }),
    ).rejects.toThrow(/5 MB or smaller/i);
  });

  it("rejects an object key belonging to another user", async () => {
    const { photoTask, alice, bob } = await seed();
    const key = `photos/${bob.id}/draft/photo.jpg`;
    const storage = storageWith({ [key]: JPEG });
    const { proofService } = services(storage);

    await expect(
      proofService.submitProof(alice, {
        taskId: photoTask.id,
        objectKeys: [key],
      }),
    ).rejects.toThrow(/does not belong to you/i);
  });

  it("refuses an photo-required proof with no photos", async () => {
    const { photoTask, alice } = await seed();
    const { proofService } = services(storageWith({}));

    await expect(
      proofService.submitProof(alice, {
        taskId: photoTask.id,
        objectKeys: [],
      }),
    ).rejects.toThrow(/requires at least one photo/i);
  });

  it("keeps optional photos on a task that does not require them", async () => {
    const { plainTask, alice } = await seed();
    const key = `photos/${alice.id}/draft/photo.jpg`;
    const storage = storageWith({ [key]: JPEG });
    const { proofService } = services(storage);

    const proof = await proofService.submitProof(alice, {
      taskId: plainTask.id,
      objectKeys: [key],
    });

    expect(proof.taskId).toBe(plainTask.id);
    const context = await proofs.findWithContext(proof.id);

    expect(context?.photos).toHaveLength(1);
  });

  it("makes no object-storage calls at all for a task without photos", async () => {
    const { plainTask, alice } = await seed();
    const storage = storageWith({});
    const statSpy = vi.spyOn(storage, "stat");
    const putSpy = vi.spyOn(storage, "put");
    const { proofService } = services(storage);

    await proofService.submitProof(alice, {
      taskId: plainTask.id,
      objectKeys: [],
    });

    expect(statSpy).not.toHaveBeenCalled();
    expect(putSpy).not.toHaveBeenCalled();
  });
});

function proofWithPhotos(alice: User) {
  const key = `photos/${alice.id}/draft/photo.jpg`;
  const storage = storageWith({ [key]: JPEG });
  const { proofService, photos } = services(storage);

  return {
    storage,
    photos,
    proofService,
    key,
  };
}

describe("photos access control", () => {
  it("hides pending photos from visitors and other users, but not the owner or admins", async () => {
    const { photoTask, alice, bob, admin } = await seed();
    const { proofService, photos, key } = proofWithPhotos(alice);

    const proof = await proofService.submitProof(alice, {
      taskId: photoTask.id,
      objectKeys: [key],
    });

    const row = first(await proofs.listPhotos(proof.id));

    const target = {
      proofId: proof.id,
      photoId: row.id,
    };

    await expect(photos.openPhoto(null, target)).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(photos.openPhoto(bob, target)).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(photos.openPhoto(alice, target)).resolves.toBeDefined();
    await expect(photos.openPhoto(admin, target)).resolves.toBeDefined();
  });

  it("keeps rejected photos restricted to the owner and admins", async () => {
    const { photoTask, alice, bob, admin } = await seed();
    const { proofService, photos, key } = proofWithPhotos(alice);

    const proof = await proofService.submitProof(alice, {
      taskId: photoTask.id,
      objectKeys: [key],
    });

    await proofs.reject({
      proofId: proof.id,
      reviewerId: admin.id,
      reason: "Blurry",
      now: new Date(),
    });

    const row = first(await proofs.listPhotos(proof.id));

    const target = {
      proofId: proof.id,
      photoId: row.id,
    };

    await expect(photos.openPhoto(null, target)).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(photos.openPhoto(bob, target)).rejects.toMatchObject({ code: "FORBIDDEN" });
    await expect(photos.openPhoto(alice, target)).resolves.toBeDefined();
    await expect(photos.openPhoto(admin, target)).resolves.toBeDefined();
  });

  it("makes approved photos public, including to unauthenticated visitors", async () => {
    const { photoTask, alice, bob, admin } = await seed();
    const { proofService, photos, key } = proofWithPhotos(alice);

    const proof = await proofService.submitProof(alice, {
      taskId: photoTask.id,
      objectKeys: [key],
    });

    const row = first(await proofs.listPhotos(proof.id));

    const target = {
      proofId: proof.id,
      photoId: row.id,
    };

    await expect(photos.openPhoto(null, target)).rejects.toMatchObject({ code: "FORBIDDEN" });

    await proofs.approve({
      proofId: proof.id,
      reviewerId: admin.id,
      now: new Date(),
    });

    await expect(photos.openPhoto(null, target)).resolves.toBeDefined();
    await expect(photos.openPhoto(bob, target)).resolves.toBeDefined();
  });

  it("refuses an photos id that belongs to a different proof", async () => {
    const { photoTask, plainTask, alice } = await seed();
    const { proofService, photos, key } = proofWithPhotos(alice);

    const proof = await proofService.submitProof(alice, {
      taskId: photoTask.id,
      objectKeys: [key],
    });

    const other = await proofService.submitProof(alice, {
      taskId: plainTask.id,
      objectKeys: [],
    });

    const row = first(await proofs.listPhotos(proof.id));

    await expect(
      photos.openPhoto(alice, {
        proofId: other.id,
        photoId: row.id,
      }),
    ).rejects.toThrow(/not part of this proof/i);
  });

  it("refuses an upload from an unauthenticated user", async () => {
    const { photos } = services(storageWith({}));

    await expect(
      photos.uploadPhoto(null, {
        proofRef: "x",
        bytes: JPEG,
      }),
    ).rejects.toMatchObject({
      code: "UNAUTHENTICATED",
    });
  });

  it("refuses an upload whose bytes are a disallowed format", async () => {
    const { alice } = await seed();
    const storage = storageWith({});
    const { photos } = services(storage);

    await expect(
      photos.uploadPhoto(alice, {
        proofRef: "x",
        bytes: GIF,
      }),
    ).rejects.toThrow(/JPEG, PNG, and WebP/i);

    expect(storage.has(`photos/${alice.id}/x`)).toBe(false);
  });

  it("stores a valid upload under the user's namespace and sniffs its type", async () => {
    const { alice } = await seed();
    const storage = storageWith({});
    const { photos } = services(storage);

    const { objectKey } = await photos.uploadPhoto(alice, {
      proofRef: "draft-1",
      bytes: JPEG,
    });

    expect(objectKey).toMatch(new RegExp(String.raw`^photos/${alice.id}/draft-1/.+\.jpg$`));
    const info = await storage.stat(objectKey);

    expect(info?.contentType).toBe(jpeg);
  });
});
