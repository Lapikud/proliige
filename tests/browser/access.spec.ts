import { expect, test } from "@playwright/test";
import { signIn } from "./signIn";

test("an admin starts on reviews after signing in", async ({ page }) => {
  await signIn(page, "seed-admin-1");

  await expect(page).toHaveURL(/\/admin\/review/);
  await expect(page.getByRole("heading", { name: "Reviews" })).toBeVisible();
});

test("a pixel cannot open admin pages", async ({ page }) => {
  await signIn(page, "seed-pixel-2");

  await Array.fromAsync(
    ["/admin", "/admin/review", "/admin/tasks", "/admin/pixels"].values().map(async (path) => {
      await page.goto(path);
      await expect(page.getByRole("heading", { name: "No access" })).toBeVisible();
    }),
  );
});
