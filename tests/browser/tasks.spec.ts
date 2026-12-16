import { expect, test } from "@playwright/test";
import { signIn } from "./signIn";

const repeatable = "Kirjuta nädala kokkuvõte";

test("a pixel pins a repeatable task and plans to do it twice", async ({ page }) => {
  await signIn(page, "seed-pixel-2");
  await page.getByRole("button", { name: `Pin ${repeatable}` }).click();
  await page.getByRole("button", { name: /^Pinned/ }).click();

  const panel = page.getByRole("dialog", { name: "Pinned tasks" });

  await expect(panel.getByText("Worth 20 pts in total once approved.")).toBeVisible();
  await panel.getByRole("button", { name: "One time more" }).click();
  await expect(panel.getByText("Worth 40 pts in total once approved.")).toBeVisible();

  await page.reload();
  await page.getByRole("button", { name: /^Pinned/ }).click();
  await expect(panel.getByText("Worth 40 pts in total once approved.")).toBeVisible();
  await panel.getByRole("button", { name: `Pin ${repeatable}` }).click();
  await expect(panel.getByText("No pinned tasks")).toBeVisible();
});

test("tasks can be narrowed from the Filter button and from the search box", async ({ page }) => {
  await signIn(page, "seed-pixel-2");
  const search = page.getByRole("combobox", { name: "Search tasks" });

  await page.getByRole("button", { name: "Filter" }).click();
  await page.getByRole("menuitem", { name: "Category" }).click();
  await page.getByRole("menuitemcheckbox", { name: "Tarkvara" }).click();
  await expect(search).toHaveValue("category:tarkvara");
  await expect(page.getByRole("link", { name: /Kirjuta jootmise juhend/ })).toBeVisible();
  await expect(page.getByRole("link", { name: /Osale Pikslipeol/ })).toBeHidden();

  await search.fill("");
  await search.pressSequentially("rep");
  await page.getByRole("option", { name: /rule:repeatable/ }).click();
  await expect(search).toHaveValue("rule:repeatable ");
  await expect(search).toBeFocused();
  await expect(page.getByRole("link", { name: /Osale Pikslipeol/ })).toBeVisible();
  await expect(page.getByRole("link", { name: /Kirjuta jootmise juhend/ })).toBeHidden();
});

test("opening Review again clears the search", async ({ page }) => {
  await signIn(page, "seed-admin-1");
  await page.goto("/admin/review?view=all&q=kokku");
  const search = page.getByRole("combobox", { name: "Search proofs" });

  await expect(search).toHaveValue("kokku");

  await page
    .getByRole("navigation", { name: "Main" })
    .getByRole("link", { name: /Review/ })
    .click();

  await expect(search).toHaveValue("");
  await expect(page).not.toHaveURL(/q=/);

  await search.fill("kokku");
  await expect(page).toHaveURL(/q=kokku/);
  await expect(search).toHaveValue("kokku");
});

test("an admin moves selected tasks to another category and back", async ({ page }) => {
  await signIn(page, "seed-admin-1");
  await page.goto("/admin/tasks");
  const helpdesk = page.getByRole("checkbox", { name: "Select all in Helpdesk" });

  await expect(() => helpdesk.check()).toPass();
  await page.getByRole("button", { name: "Actions for selected tasks" }).click();
  await page.getByRole("menuitem", { name: "Move to" }).press("ArrowRight");
  await page.getByRole("menuitem", { name: "Elektroonika" }).click();
  await expect(page.getByText(/^Moved \d tasks\.$/)).toBeVisible();

  await page
    .getByRole("button", {
      name: "Undo",
      exact: true,
    })
    .click();

  await expect(page.getByText(/^Moved \d tasks back\.$/)).toBeVisible();
});
