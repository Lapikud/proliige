import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { createTaskService } from "~/core/services/task";
import type { TaskPolicy } from "~/domain/task";
import type { User } from "~/domain/user";
import { createCategoryRepository } from "~/infra/db/category/repo";
import { createTaskRepository } from "~/infra/db/task/repo";
import { createUserRepository } from "~/infra/db/user/repo";
import { connect, seedUsers, truncateAll } from "./helpers";

const { client, db } = connect();
const tasks = createTaskRepository(db);

const taskService = createTaskService({
  tasks,
  clock: { now: () => new Date() },
});

afterAll(async () => client.end());
beforeEach(async () => truncateAll(db));

async function seed() {
  const people = await seedUsers(createUserRepository(db));

  const category = await createCategoryRepository(db).create({
    name: "Room",
    slug: "room",
  });

  const create = (title: string, policy: TaskPolicy, suggestionPending = false) =>
    tasks.create({
      title,
      policy,
      suggestionPending,
      description: "",
      categoryId: category.id,
      points: 10,
      cooldownSeconds: null,
      photoRequired: false,
      photoInstructions: null,
      textRequired: false,
    });

  return {
    ...people,
    once: await create("Once", "one_per_user"),
    often: await create("Often", "repeatable"),
    suggested: await create("Suggested", "repeatable", true),
  };
}

const pins = async (user: User) => {
  const items = await taskService.listOpenTasks(user);

  return items.map(({ task, pinnedTimes }) => [task.title, pinnedTimes]);
};

describe("pinning tasks", () => {
  it("keeps pins per user, and pinning again changes the count", async () => {
    const { alice, bob, often, once } = await seed();

    await taskService.setPinnedTimes(alice, once.id, 1);
    await taskService.setPinnedTimes(alice, once.id, 1);
    await taskService.setPinnedTimes(alice, often.id, 1);
    await taskService.setPinnedTimes(alice, often.id, 4);

    expect(await pins(alice)).toEqual([
      ["Often", 4],
      ["Once", 1],
    ]);

    expect(await pins(bob)).toEqual([
      ["Often", 0],
      ["Once", 0],
    ]);

    const item = await taskService.getTask(alice, often.id);

    expect(item?.pinnedTimes).toBe(4);

    await taskService.setPinnedTimes(alice, often.id, 0);
    await taskService.setPinnedTimes(alice, often.id, 0);

    expect(await pins(alice)).toEqual([
      ["Often", 0],
      ["Once", 1],
    ]);
  });

  it("refuses more than one time unless the task is repeatable", async () => {
    const { alice, once, often } = await seed();

    await expect(taskService.setPinnedTimes(alice, once.id, 2)).rejects.toThrow(/Only repeatable/);

    await expect(taskService.setPinnedTimes(alice, often.id, 100)).rejects.toMatchObject({
      code: "VALIDATION",
    });

    expect(await pins(alice)).toEqual([
      ["Often", 0],
      ["Once", 0],
    ]);
  });

  it("refuses tasks a pixel cannot see, and users who cannot browse tasks", async () => {
    const { alice, admin, suggested, once } = await seed();

    await expect(taskService.setPinnedTimes(alice, suggested.id, 1)).rejects.toMatchObject({
      code: "NOT_FOUND",
    });

    await expect(taskService.setPinnedTimes(admin, once.id, 1)).rejects.toMatchObject({
      code: "FORBIDDEN",
    });
  });
});
