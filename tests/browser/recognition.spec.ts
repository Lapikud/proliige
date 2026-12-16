import { expect, test } from "@playwright/test";
import { signIn } from "./signIn";

const publishLabel = "Recognize 2 people";
const linksLabel = "Achievement links";

test("an admin recognizes two people with a new badge, then edits the text", async ({ page }) => {
  await signIn(page, "seed-admin-1");
  await page.goto("/admin/contributions");

  await page.getByRole("searchbox", { name: "Search people" }).fill("Seed Pixel 1");
  await page.getByRole("checkbox", { name: "Seed Pixel 1" }).check();
  await page.getByRole("searchbox", { name: "Search people" }).fill("Seed Pixel 2");
  await page.getByRole("checkbox", { name: "Seed Pixel 2" }).check();
  await expect(page.getByText("2 selected")).toBeVisible();

  await page.getByRole("button", { name: "Add a badge" }).click();
  await page.getByRole("textbox", { name: "Badge name" }).fill("Browser badge");
  await page.getByRole("button", { name: "Save badge" }).click();
  await expect(page.getByText("Selected: Browser badge")).toBeVisible();

  await page.getByRole("button", { name: publishLabel }).click();
  await expect(page.getByText("Describe the contribution.")).toBeVisible();

  await page.getByRole("textbox", { name: "Contribution" }).fill("Repaired the projector.");
  await page.getByRole("textbox", { name: linksLabel }).fill("not a link");
  await page.getByRole("button", { name: publishLabel }).click();
  await expect(page.getByText(/must be full URLs/)).toBeVisible();

  await page
    .getByRole("textbox", { name: linksLabel })
    .fill("[Photos](https://example.com/photos)");

  await page.getByRole("button", { name: publishLabel }).click();
  await expect(page.getByText("Recognition published.")).toBeVisible();
  await expect(page.getByRole("textbox", { name: "Contribution" })).toHaveValue("");

  await expect(page.getByText("Repaired the projector.").first()).toBeVisible();
  await page.getByRole("button", { name: "Post actions" }).first().click();
  await page.getByRole("menuitem", { name: "Edit…" }).click();

  const dialog = page.getByRole("dialog", { name: "Edit recognition" });

  await expect(dialog.getByText("Selected: Browser badge")).toBeVisible();

  await expect(dialog.getByRole("textbox", { name: linksLabel })).toHaveValue(
    "[Photos](https://example.com/photos)",
  );

  await dialog.getByRole("textbox", { name: "Contribution" }).fill("Repaired both projectors.");
  await dialog.getByRole("button", { name: "Save changes" }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByText("Repaired both projectors.").first()).toBeVisible();
});
