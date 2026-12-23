import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const heading = (page: Page, name: string) => page.getByRole("heading", { level: 1, name });

async function expectAccessible(page: Page) {
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(", ")}`)).toEqual([]);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow, "horizontal overflow").toBeLessThanOrEqual(0);
}

test("every screen is accessible and fits in both themes", async ({ page }) => {
  await page.goto("/#/laptops");
  await expect(page.getByRole("listitem")).toHaveCount(3);
  for (const next of ["light", "dark"]) {
    await page.goto("/#/laptops");
    await page.getByRole("button", { name: `Use ${next} theme` }).click();
    for (const [path, title] of [
      ["/laptops", "Your laptops"],
      ["/laptops/device-001", "Device 001"],
      ["/laptops/device-002", "Device 002"],
      ["/laptops/new", "Add a laptop"],
      ["/laptops/device-001/edit", "Edit Device 001"],
      ["/safety", "Safety rules"],
      ["/missing", "Page not found"],
    ] as const) {
      await page.goto(`/#${path}`);
      await expect(heading(page, title)).toBeVisible();
      await expectAccessible(page);
    }
  }
});

test("a laptop can be added, edited, reloaded and removed", async ({ page }) => {
  await page.goto("/#/laptops");
  await page.getByRole("link", { name: "Add a laptop" }).click();
  await expect(heading(page, "Add a laptop")).toBeFocused();

  await page.getByRole("button", { name: "Save laptop" }).click();
  await expect(page.getByLabel("Name for this laptop")).toBeFocused();
  await expect(page.getByText("Enter a name for this laptop")).toBeVisible();
  await expectAccessible(page);

  await page.getByLabel("Name for this laptop").fill("Kitchen laptop");
  await page.getByLabel("Manufacturer").fill("HP");
  await page.getByLabel("Model", { exact: false }).last().fill("EliteBook");
  await page.getByLabel("Serial number").fill("SECRET123");
  await page.getByLabel("Memory (RAM)").fill("8 GB");
  await page.getByRole("button", { name: "Save laptop" }).click();

  await expect(heading(page, "Kitchen laptop")).toBeVisible();
  await expect(page.getByText("HP EliteBook")).toBeVisible();
  await expect(page.getByText("No documentation yet")).toBeVisible();
  await expect(page.getByText("SECRET123")).toHaveCount(0);

  await page.reload();
  await expect(page.getByText("8 GB")).toBeVisible();
  await page.getByRole("button", { name: "Show serial number" }).click();
  await expect(page.getByText("SECRET123")).toBeVisible();

  await page.getByRole("link", { name: "Edit details" }).click();
  await page.getByLabel("Name for this laptop").fill("Office laptop");
  await page.getByLabel("Memory (RAM)").fill("");
  await page.getByRole("button", { name: "Save laptop" }).click();
  await expect(heading(page, "Office laptop")).toBeVisible();
  await page.reload();
  await expect(heading(page, "Office laptop")).toBeVisible();
  await expect(page.getByText("8 GB")).toHaveCount(0);

  await page.getByRole("button", { name: "Remove Office laptop" }).click();
  await page.getByRole("button", { name: "Keep laptop" }).click();
  await page.getByRole("button", { name: "Remove Office laptop" }).click();
  await page.getByRole("button", { name: "Remove permanently" }).click();
  await expect(heading(page, "Your laptops")).toBeVisible();
  await expect(page.getByRole("listitem")).toHaveCount(3);
});

test("a removed starter device stays removed", async ({ page }) => {
  await page.goto("/#/laptops/device-003");
  await page.getByRole("button", { name: "Remove Device 003" }).click();
  await page.getByRole("button", { name: "Remove permanently" }).click();
  await expect(page.getByRole("listitem")).toHaveCount(2);
  await page.reload();
  await expect(page.getByRole("listitem")).toHaveCount(2);
});

test("a Windows product key is refused", async ({ page }) => {
  await page.goto("/#/laptops/device-001/edit");
  await page.getByLabel("Serial number").fill("ABCDE-12345-FGHIJ-67890-KLMNO");
  await page.getByRole("button", { name: "Save laptop" }).click();
  await expect(page.getByText("This looks like a Windows product key")).toBeVisible();
});

test("every laptop page and the safety page show what not to do", async ({ page }) => {
  for (const path of ["laptops/device-001", "laptops/device-002", "laptops/device-003", "safety"]) {
    await page.goto(`/#/${path}`);
    await expect(page.getByRole("heading", { level: 2, name: "WHAT NOT TO DO" })).toBeVisible();
  }
});

for (const failure of ["missing", "blocked"]) {
  test(`${failure} storage is explained`, async ({ page }) => {
    await page.addInitScript((kind) => {
      if (kind === "missing") Object.defineProperty(window, "indexedDB", { value: undefined });
      else
        IDBFactory.prototype.open = () => {
          throw new DOMException("Blocked", "SecurityError");
        };
    }, failure);
    await page.goto("/#/laptops");
    await expect(heading(page, "Saved laptops could not be opened")).toBeVisible();
  });
}

test("the app opens offline after the first visit", async ({ page, context }) => {
  await page.goto("/");
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload();
  await expect(heading(page, "Repair Quest")).toBeVisible();
  await context.setOffline(true);
  await page.reload();
  await expect(heading(page, "Repair Quest")).toBeVisible();
});
