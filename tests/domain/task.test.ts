import { describe, expect, it } from "vitest";
import { planRepeats } from "~/domain/task";

const day = 24 * 60 * 60;

const repeatable = {
  points: 20,
  policy: "repeatable",
  cooldownSeconds: 2 * day,
} as const;

describe("planRepeats", () => {
  it("gives the task's points and no wait for one time", () => {
    expect(planRepeats(repeatable, 1)).toEqual({
      times: 1,
      points: 20,
      waitSeconds: 0,
    });
  });

  it("multiplies the points and waits out the cooldown between times", () => {
    expect(planRepeats(repeatable, 3)).toEqual({
      times: 3,
      points: 60,
      waitSeconds: 4 * day,
    });
  });

  it("needs no wait without a cooldown", () => {
    expect(
      planRepeats(
        {
          ...repeatable,
          cooldownSeconds: null,
        },
        3,
      ).waitSeconds,
    ).toBe(0);
  });

  it("counts a task once when it is no longer repeatable", () => {
    expect(
      planRepeats(
        {
          ...repeatable,
          policy: "one_per_user",
        },
        3,
      ),
    ).toMatchObject({
      times: 1,
      points: 20,
      waitSeconds: 0,
    });
  });
});
