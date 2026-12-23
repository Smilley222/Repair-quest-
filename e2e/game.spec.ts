import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const button = (page: Page, name: string | RegExp) => page.getByRole("button", { name });

async function goTo(page: Page, place: "Terminal" | "Workbench") {
  const tab = page.getByRole("group", { name: "Where to work" }).getByRole("button", { name: place });
  if (await tab.isVisible()) await tab.click();
}
async function run(page: Page, line: string) {
  await goTo(page, "Terminal");
  await page.getByLabel("Type a command").fill(line);
  await page.getByLabel("Type a command").press("Enter");
}
async function rub(page: Page, part: string, tool: string) {
  await button(page, `Inspect ${part}, dirty`).click();
  await page.getByRole("radio", { name: tool }).check();
  const area = (await page.getByRole("dialog").locator("canvas").boundingBox())!;
  for (let pass = 0; pass < 6 && !(await page.getByRole("dialog").getByText(`${part} is clean.`).isVisible()); pass++) {
    await page.mouse.move(area.x + 2, area.y + 2);
    await page.mouse.down();
    for (let row = 0; row <= 6; row++) {
      const y = area.y + 2 + ((area.height - 4) * row) / 6;
      await page.mouse.move(area.x + (row % 2 ? area.width - 2 : 2), y);
      await page.mouse.move(area.x + (row % 2 ? 2 : area.width - 2), y, { steps: 12 });
    }
    await page.mouse.up();
  }
  await expect(page.getByRole("dialog").getByText(`${part} is clean.`)).toBeVisible();
  await button(page, "Done").click();
}
async function check(page: Page) {
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(", ")}`)).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
}
const unlock = (page: Page, stars: Record<string, number>) =>
  page.addInitScript((saved) => {
    if (!localStorage.getItem("repair-quest-progress-v1")) localStorage.setItem("repair-quest-progress-v1", saved);
  }, JSON.stringify({ stars, commands: [], parts: [] }));

test("the first job can be played from the shop to three stars", async ({ page }) => {
  await page.goto("/");
  await check(page);
  await page.getByRole("link", { name: "Start this job" }).click();
  await check(page);
  await run(page, "sensors");
  await button(page, "Name the faulty part").click();
  await check(page);
  await page.getByRole("dialog").getByRole("button", { name: "Keyboard", exact: true }).click();
  await expect(page.getByText("Good call.")).toBeVisible();
  await run(page, "shutdown now");
  await goTo(page, "Workbench");
  await button(page, "Unplug charger").click();
  await rub(page, "Keyboard", "Soft brush");
  await rub(page, "Screen", "Damp cloth");
  await button(page, "Turn on").click();
  await run(page, "echo it works");
  await button(page, "Hand it back").click();
  await expect(page.getByRole("heading", { level: 1, name: "Fixed!" })).toBeVisible();
  await expect(page.getByRole("img", { name: "3 of 3 stars" })).toBeVisible();
  await check(page);

  await page.reload();
  await page.goto("/#/notebook");
  await expect(page.getByText("shutdown now")).toBeVisible();
  await check(page);
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 2, name: "Sounds like a jet" })).toBeVisible();
});

test("an internal job needs opening, a held fan and closing again", async ({ page }) => {
  await unlock(page, { crumbs: 3 });
  await page.goto("/#/job/hot");
  await run(page, "sensors");
  await expect(page.getByText("+97.0°C")).toBeVisible();
  await button(page, "Name the faulty part").click();
  await page.getByRole("dialog").getByRole("button", { name: "Fan", exact: true }).click();
  await run(page, "shutdown now");
  await goTo(page, "Workbench");
  await button(page, "Unplug charger").click();
  await button(page, "Put on wrist strap").click();
  await button(page, "Flip over").click();
  for (let n = 1; n <= 6; n++) await button(page, `Take out screw ${n}`).click();
  await button(page, "Lift off the bottom panel").click({ position: { x: 20, y: 80 } });
  await button(page, "Unplug the battery connector").click();
  await check(page);

  await button(page, "Inspect Fan, dirty").click();
  await page.getByRole("radio", { name: "Canned air" }).check();
  await check(page);
  await page.getByRole("dialog").locator("canvas").click();
  await expect(page.getByRole("dialog").getByText("The air spun the fan")).toBeVisible();
  await button(page, "Hold the fan still").click();
  await button(page, "Done").click();
  await rub(page, "Fan", "Soft brush");
  await rub(page, "Heatsink", "Canned air");

  await button(page, "Plug in the battery connector").click();
  await button(page, "Close panel").click();
  for (let n = 1; n <= 6; n++) await button(page, `Put back screw ${n}`).click();
  await button(page, "Turn on").click();
  await run(page, "sensors");
  await expect(page.getByText("+46.0°C")).toBeVisible();
  await button(page, "Hand it back").click();
  await expect(page.getByRole("img", { name: "2 of 3 stars" })).toBeVisible();
});

test("a swollen battery job is won by stopping", async ({ page }) => {
  await unlock(page, { crumbs: 1, hot: 1, charge: 1, memory: 1, slow: 1, coffee: 1 });
  await page.goto("/#/job/bulge");
  await run(page, "upower -d");
  await button(page, "Name the faulty part").click();
  await page.getByRole("dialog").getByRole("button", { name: "Battery", exact: true }).click();
  await run(page, "shutdown now");
  await goTo(page, "Workbench");
  await button(page, "Unplug charger").click();
  await button(page, "Flip over").click();
  await check(page);
  await button(page, "Unsafe, stop job").click();
  await expect(page.getByRole("heading", { level: 1, name: "Right call. Job stopped." })).toBeVisible();
});

test("a part can be cleaned with the keyboard alone", async ({ page }) => {
  await page.goto("/#/job/crumbs");
  await run(page, "shutdown now");
  await goTo(page, "Workbench");
  await button(page, "Unplug charger").click();
  await button(page, "Inspect Keyboard, dirty").press("Enter");
  const canvas = page.getByRole("dialog").locator("canvas");
  await canvas.focus();
  const clean = page.getByRole("dialog").getByText("Keyboard is clean.");
  for (let i = 0; i < 14; i++) await page.keyboard.press("ArrowLeft");
  for (let i = 0; i < 10; i++) await page.keyboard.press("ArrowUp");
  for (let row = 0; row < 40 && !(await clean.isVisible()); row++) {
    for (let i = 0; i < 13; i++) await page.keyboard.press(row % 2 ? "ArrowLeft" : "ArrowRight");
    await page.keyboard.press(Math.floor(row / 9) % 2 ? "ArrowUp" : "ArrowDown");
  }
  await expect(clean).toBeVisible();
});

test("a locked job sends the player back to the shop", async ({ page }) => {
  await page.goto("/#/job/final");
  await expect(page.getByRole("heading", { level: 1, name: "Repair Quest" })).toBeVisible();
});

test("clues are free, and giving up names the part for one star", async ({ page }) => {
  await page.goto("/#/job/crumbs");
  await button(page, "Get a clue").click();
  const dialog = page.getByRole("dialog");
  for (let n = 1; n <= 5; n++) {
    await expect(dialog.getByRole("heading", { name: `Clue ${n} of 5` })).toBeVisible();
    await expect(dialog.getByRole("listitem")).toHaveCount(n);
    if (n < 5) await button(page, "Next clue").click();
  }
  await expect(button(page, "Next clue")).toBeHidden();
  await check(page);
  await button(page, "Keep looking").click();
  await expect(page.getByRole("img", { name: "3 of 3 stars" })).toBeVisible();
  await check(page);
  await button(page, "Clues 5/5").click();
  await button(page, /I give up/).click();
  await expect(page.getByText("It was the keyboard.")).toBeVisible();
  await expect(page.getByRole("img", { name: "2 of 3 stars" })).toBeVisible();
  await expect(page.getByText("Shut it down before you touch it")).toBeVisible();
});
