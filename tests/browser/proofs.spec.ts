import { expect, test } from "@playwright/test";
import { signIn } from "./signIn";

test("a proof with a photo goes from submitting to approval and back", async ({ browser }) => {
  const pixel = await browser.newPage();

  await signIn(pixel, "seed-pixel-7");
  await pixel.getByRole("link", { name: /Osale Pikslipeol/ }).click();

  await pixel.getByLabel(/Add photos/).setInputFiles({
    name: "party.png",
    mimeType: "image/png",
    buffer: await pixel.screenshot(),
  });

  await expect(pixel.getByRole("img", { name: "party.png" })).toBeVisible();
  const submit = pixel.getByRole("button", { name: /^Submit/ });

  await submit.click();
  await expect(submit).toBeHidden();

  await pixel.goto("/proofs");
  const proof = pixel.getByRole("listitem").filter({ hasText: "Osale Pikslipeol" });

  await proof.getByRole("button", { name: "Ask a reviewer" }).click();
  await pixel.getByLabel("Seed Admin 1").check();
  await pixel.getByRole("button", { name: "Ask for a review" }).click();
  await expect(proof.getByText(/waiting on Seed Admin 1/)).toBeVisible();

  const admin = await browser.newPage();

  await signIn(admin, "seed-admin-1");
  await expect(admin).toHaveURL(/admin\/review/);

  const card = admin
    .getByRole("region", { name: "Pending proofs" })
    .getByRole("listitem")
    .filter({ hasText: "Seed Pixel 7" });

  await card.getByRole("button", { name: "Approve" }).click();

  await admin
    .getByRole("button", {
      name: "Undo",
      exact: true,
    })
    .click();

  await expect(admin.getByText("1 back in the pending queue.")).toBeVisible();

  await pixel.reload();
  await expect(proof.getByText(/waiting on Seed Admin 1/)).toBeVisible();
});

test("an admin adds an approved own task to the task list", async ({ browser }) => {
  const title = "Ehitasin töölaua ümber";
  const admin = await browser.newPage();

  await signIn(admin, "seed-admin-1");
  await admin.getByRole("button", { name: new RegExp(`View proof details.*${title}`) }).click();
  await admin.getByRole("link", { name: "Add to task list" }).click();

  const form = admin.getByRole("dialog", { name: "New task" });

  await expect(form.getByLabel("Title")).toHaveValue(title);
  await expect(form.getByLabel("Points")).toHaveValue("80");
  await form.getByRole("button", { name: "Create task" }).click();
  await expect(form).toBeHidden();

  const pixel = await browser.newPage();

  await signIn(pixel, "seed-pixel-2");
  await expect(pixel.getByRole("link", { name: new RegExp(title) })).toBeVisible();
});
