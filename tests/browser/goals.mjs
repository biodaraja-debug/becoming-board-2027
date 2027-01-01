// Walks through the Goals and Quarters pages in a real browser, against the practice database.
// Usage: node tests/browser/goals.mjs <folder for screenshots>
import assert from "node:assert/strict";
import { base, browser, login, network, noSideScroll, ok, open, out, problems } from "./helpers.mjs";

const phone = await open({ width: 390, height: 844 });
phone.on("dialog", (d) => d.accept());
await login(phone);
const saved = () => phone.getByText("Saved", { exact: true }).waitFor();
const go = async (path) => { await phone.goto(base + path); await phone.waitForLoadState("networkidle"); };
const quarter = (n) => phone.getByRole("region", { name: new RegExp(`^Q${n}`) });
const card = (title) => phone.getByRole("listitem", { name: title });
const has = (locator, text) => locator.filter({ hasText: text }).waitFor();
const cards = () => phone.getByRole("listitem").filter({ has: phone.getByRole("combobox") }).count();

await go("/goals");
await has(phone.locator("header"), "0 of 48 done");
for (const [n, total] of [[1, 28], [2, 10], [3, 6], [4, 4]]) await has(quarter(n), `0 of ${total} done`);
await has(card(/Greek mobility/), "Overdue: 31 Dec 2026");
assert.equal(await cards(), 28);
await phone.screenshot({ path: `${out}/goals.png`, fullPage: true });
ok("goals: all 48 are there, grouped by quarter, with the overdue one marked");

await card("Update LinkedIn").getByRole("combobox").selectOption("Done");
assert.ok(await phone.locator(".confetti").count() > 0);
await has(quarter(1), "1 of 28 done");
await saved();
await phone.getByLabel("Area", { exact: true }).first().selectOption("Immigration");
await phone.getByText("8 of 48 goals shown").waitFor();
await phone.getByLabel("Status", { exact: true }).selectOption("Done");
await phone.getByText("No goals match").waitFor();
await phone.getByRole("button", { name: "Show all goals" }).click();
ok("goals: finishing one celebrates, and both filters work");

await phone.getByLabel("Status", { exact: true }).selectOption("Not started");
const first = card("Read my first book");
await first.getByRole("combobox").selectOption("Restrategise");
await first.getByLabel("New wording").fill("Read one short book");
await first.locator("label").filter({ hasText: "Q2" }).click();
await first.getByLabel("New deadline").fill("2027-05-20");
await phone.screenshot({ path: `${out}/goals-rethink.png` });
await first.getByRole("button", { name: "Save new plan" }).click();
await has(phone.getByRole("status"), "Moved to Q2");
await saved();
await go("/goals");
await has(quarter(1), "1 of 27 done");
await quarter(2).getByRole("button", { expanded: false }).first().click();
const moved = card("Read one short book");
await moved.getByText("Original wording").click();
await has(moved, "Read my first book");
await has(moved, "Q1, by 31 Jan 2027");
assert.equal(await moved.getByRole("combobox").inputValue(), "Not started");
await moved.scrollIntoViewIfNeeded();
await phone.screenshot({ path: `${out}/goals-history.png` });
ok("goals: restrategising moves a goal and keeps its original wording");

await phone.locator("details summary").filter({ hasText: "Add a goal" }).click();
const form = phone.locator("details form");
await form.getByRole("button", { name: "Add goal" }).click();
await has(form.getByRole("alert"), "Write the goal first");
await form.getByLabel("Goal", { exact: true }).fill("Practice goal");
await form.getByRole("button", { name: "Add goal" }).click();
await phone.getByRole("button", { name: "OK" }).click();
await saved();
await card("Practice goal").getByRole("button", { name: "Edit" }).click();
await card("Practice goal").getByLabel("Notes").fill("A note to myself");
await phone.waitForTimeout(900);
await saved();
await go("/goals");
await has(card("Practice goal"), "A note to myself");
await card("Practice goal").getByRole("button", { name: "Edit" }).click();
await phone.screenshot({ path: `${out}/goals-edit.png` });
await card("Practice goal").getByRole("button", { name: "Delete" }).click();
await saved();
await go("/goals");
assert.equal(await card("Practice goal").count(), 0);
ok("goals: adding, editing and deleting are saved");

await go("/quarters");
await has(quarter(1), "1 of 27");
await has(quarter(1), "€2,800.00");
await has(quarter(1), "Not started: 26");
await quarter(1).getByLabel("What have I achieved?").fill("I asked for help early.");
await phone.waitForTimeout(900);
await saved();
network.off = true;
await phone.route("**/rest/v1/**", (r) => (r.request().method() === "GET" ? r.continue() : r.abort()));
await quarter(1).getByLabel("How near am I").fill("Closer than in December.");
await phone.getByText("Not saved yet.").waitFor();
await go("/quarters");
await phone.unroute("**/rest/v1/**");
await phone.getByRole("button", { name: "Try now" }).click();
await saved();
network.off = false;
await go("/quarters");
assert.equal(await quarter(1).getByLabel("What have I achieved?").inputValue(), "I asked for help early.");
assert.equal(await quarter(1).getByLabel("How near am I").inputValue(), "Closer than in December.");
await phone.screenshot({ path: `${out}/quarters.png`, fullPage: true });
await quarter(2).getByRole("button", { expanded: false }).first().click();
await has(quarter(2), "Not there yet");
await has(quarter(2), "0 of 11");
ok("quarters: numbers are right, and answers survive a failed save and a reload");

for (const width of [390, 320]) {
  await phone.setViewportSize({ width, height: 800 });
  for (const path of ["/goals", "/quarters"]) { await go(path); await noSideScroll(phone, `${path} at ${width}`); }
}
await phone.setViewportSize({ width: 1280, height: 900 });
for (const path of ["/goals", "/quarters"]) {
  await go(path);
  await noSideScroll(phone, `${path} on desktop`);
  await phone.screenshot({ path: `${out}${path}-desktop.png`, fullPage: path === "/quarters" });
}
ok("no sideways scrolling or emojis at 320px, 390px and desktop");
assert.deepEqual(problems, []);
ok("no browser errors and no requests to other companies");
await browser.close();
