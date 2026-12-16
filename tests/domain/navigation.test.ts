import { describe, expect, it } from "vitest";
import type { User } from "~/domain/user";
import { currentNavHref, navItemsFor, startPageFor } from "~/lib/navigation";

const person = (roles: User["roles"]): User => ({
  id: "u1",
  ipaUniqueId: "ipa-u1",
  uid: "u1",
  displayName: "U",
  excluded: false,
  roles,
});

const visitor = null;
const ipauser = person([]);
const member = person(["member"]);
const pixel = person(["member", "pixel"]);
const admin = person(["admin"]);

const profile = "/users/u1";
const feed = "/";
const reviews = "/admin/review";

const links = (user: User | null, where: "desktop" | "mobile") =>
  navItemsFor(user)
    .filter((item) => item.only === undefined || item.only === where)
    .map((item) => item.href);

describe("navItemsFor", () => {
  it.each([
    ["a visitor", visitor, [feed, "/login"]],
    ["a signed-in account in no group", ipauser, [feed, profile]],
    ["a member", member, [feed, "/tasks/suggest", profile]],
    ["a pixel", pixel, [feed, "/tasks", profile]],
    ["an admin", admin, [feed, reviews, "/admin", profile]],
  ] as const)("gives %s their phone tabs", (_who, user, expected) => {
    expect(links(user, "mobile")).toEqual(expected);
  });

  it("keeps the phone tab bar to five tabs or fewer for every role", () => {
    for (const user of [visitor, ipauser, member, pixel, admin]) {
      expect(links(user, "mobile").length).toBeLessThanOrEqual(5);
    }
  });

  it("manages categories from the task page instead of the nav", () => {
    expect(links(admin, "desktop")).not.toContain("/admin/categories");
    expect(links(admin, "mobile")).not.toContain("/admin/categories");
  });

  it("shows the reviewer the number of reviews requested from them", () => {
    expect(navItemsFor(admin, 3).find((item) => item.href === reviews)?.count).toBe(3);
  });

  it("falls back to a quiet count of every waiting proof when nothing is requested", () => {
    const review = navItemsFor(admin, 0, 5).find((item) => item.href === reviews);

    expect(review?.count).toBe(5);
    expect(review?.quietCount).toBe(true);

    expect(navItemsFor(admin, 2, 5).find((item) => item.href === reviews)?.quietCount).toBe(false);
  });
});

describe("currentNavHref", () => {
  it.each([
    [feed, "/"],
    ["/admin", "/admin"],
    ["/admin/pixels", "/admin"],
    [reviews, reviews],
    ["/notifications", undefined],
  ])("on %s marks %s", (pathname, expected) => {
    expect(currentNavHref(pathname, navItemsFor(admin))).toBe(expected);
  });
});

describe("startPageFor", () => {
  it.each([
    ["an admin", admin, reviews],
    ["a member", member, "/"],
    ["a pixel", pixel, "/tasks"],
    ["a signed-in account in no group", ipauser, "/"],
  ] as const)("sends %s to the page their role is for", (_who, user, expected) => {
    expect(startPageFor(user)).toBe(expected);
  });
});
