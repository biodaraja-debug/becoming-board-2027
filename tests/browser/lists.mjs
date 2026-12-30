// Walks through the Money and Career pages in a real browser, against the practice database.
// Usage: node tests/browser/lists.mjs <folder for screenshots>
import assert from "node:assert/strict";
import { base, browser, login, network, noSideScroll, ok, open, out, problems } from "./helpers.mjs";

const phone = await open({ width: 390, height: 844 }, { reducedMotion: "reduce" });
phone.on("dialog", (d) => d.accept());
await login(phone);
const saved = () => phone.getByText("Saved", { exact: true }).waitFor();
const go = async (path) => { await phone.goto(base + path); await phone.waitForLoadState("networkidle"); };
const section = (name) => phone.getByRole("region", { name });
const pick = (scope, name) => scope.locator("label").filter({ hasText: name }).first().click();
const tile = (label) => phone.getByText(label, { exact: true }).locator("..");
const has = (locator, text) => locator.filter({ hasText: text }).waitFor();

await go("/money");
await has(phone.locator("header"), "€2,800.00");
await has(tile("Still to go"), "€5,200.00");
await has(tile("Needed per month"), "€1,040.00");
await has(section("Month by month"), "€6,568.37");
await phone.screenshot({ path: `${out}/money-empty.png`, fullPage: true });
ok("money: an empty page matches the sheet's numbers");

const log = section("Log it here"), list = section("My transactions");
await log.getByRole("button", { name: "Add expense" }).click();
await has(log.getByRole("alert"), "Type the amount");
const started = Date.now();
await log.getByLabel("Amount in euros").fill("12,50");
await pick(log, "Food & transport");
await log.getByRole("button", { name: "Add expense" }).click();
await saved();
assert.ok(Date.now() - started < 3000);
await has(phone.locator("header"), "€2,787.50");
await pick(log, "Income");
await log.getByLabel("Amount in euros").fill("1.400");
await pick(log, "Stipend");
await log.getByLabel("What was it?").fill("January stipend");
await log.getByRole("button", { name: "Add income" }).click();
await log.getByLabel("Amount in euros").fill("100");
await pick(log, "Biodaraja");
await log.getByRole("button", { name: "Add income" }).click();
await has(phone.locator("header"), "€4,287.50");
await has(tile("Extra income earned"), "€100.00");
await saved();
await go("/money");
assert.equal(await list.getByRole("listitem").count(), 3);
await has(phone.locator("header"), "€4,287.50");
ok("money: income and expenses are saved, and only extra income counts as extra");

await list.getByRole("button", { name: /Food & transport/ }).click();
await list.getByLabel("Amount in euros").fill("");
await has(list.getByRole("alert"), "Not saved yet");
await list.getByLabel("Amount in euros").fill("20");
await phone.waitForTimeout(900);
await saved();
await phone.screenshot({ path: `${out}/money-edit.png` });
await go("/career"); // moving between pages must not lose or undo a change
await phone.getByRole("link", { name: "Money" }).click();
await has(phone.locator("header"), "€4,280.00");
await list.getByRole("button", { name: /Biodaraja/ }).click();
await list.getByRole("button", { name: "Delete" }).click();
await saved();
await go("/money");
await has(phone.locator("header"), "€4,180.00");
assert.equal(await list.getByRole("listitem").count(), 2);
ok("money: edits save themselves, and deleted entries stay deleted");

const months = section("Month by month");
await months.locator("summary").filter({ hasText: "June" }).click();
await months.getByRole("button", { name: "Add a June plan" }).click();
await months.getByLabel("Planned in, euros").fill("1000");
await months.getByLabel("Planned out, euros").fill("500");
await has(months.locator("summary").filter({ hasText: "June" }), "€7,068.37");
await phone.waitForTimeout(900);
await saved();
await phone.screenshot({ path: `${out}/money-full.png`, fullPage: true });
await go("/money");
await has(months.locator("summary").filter({ hasText: "June" }), "€7,068.37");
ok("money: a plan can be added from June");

network.off = true;
await phone.route("**/rest/v1/**", (r) => (r.request().method() === "GET" ? r.continue() : r.abort()));
await log.getByLabel("Amount in euros").fill("5");
await pick(log, "Phone bill");
await log.getByRole("button", { name: "Add expense" }).click();
await phone.getByText("Not saved yet.").first().waitFor();
await phone.screenshot({ path: `${out}/money-not-saved.png` });
await go("/money");
await has(phone.locator("header"), "€4,175.00");
await phone.unroute("**/rest/v1/**");
await phone.getByRole("button", { name: "Try now" }).click();
await saved();
network.off = false;
await go("/money");
assert.equal(await list.getByRole("listitem").count(), 3);
await has(phone.locator("header"), "€4,175.00");
ok("money: a failed save warns me, survives a reload, and is added exactly once");

await go("/career");
await phone.screenshot({ path: `${out}/career-empty.png`, fullPage: true });
const form = phone.locator("details form"), mine = section("My list");
await form.getByRole("button", { name: "Add to my list" }).click();
await has(form.getByRole("alert"), "Type a name");
await form.getByLabel("Organisation / person").fill("Example Lab");
await form.getByLabel("Country").fill("Spain");
await form.getByLabel("Contact or link").fill("example.org/jobs");
await form.getByLabel("Notes").fill("Ask about the imaging project.");
await form.getByRole("button", { name: "Add to my list" }).click();
await saved();
await has(tile("Internship hosts"), "1 of 30");
await has(tile("Sent this week"), "0 of 5");
await mine.getByLabel("Status of Example Lab").selectOption("Applied");
await has(tile("Sent this week"), "1 of 5");
const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Athens" }).format(new Date());
await mine.getByRole("button", { name: "Edit Example Lab" }).click();
assert.equal(await mine.getByLabel("Date sent").inputValue(), today);
await mine.getByLabel("Follow up on").fill(today);
await phone.screenshot({ path: `${out}/career-edit.png`, fullPage: true });
await phone.waitForTimeout(900);
await saved();
await mine.getByRole("button", { name: "Done" }).click();
await has(tile("Follow-ups due"), "1");
await phone.locator("summary").click();
await form.getByLabel("Organisation / person").fill("Second contact");
await pick(form, "Networking");
await form.getByRole("button", { name: "Add to my list" }).click();
await saved();
await go("/career");
assert.deepEqual(await mine.getByRole("heading", { level: 3 }).allInnerTexts(), ["Example Lab", "Second contact"]);
assert.equal(await mine.getByRole("link", { name: "example.org/jobs" }).getAttribute("href"), "https://example.org/jobs");
await has(mine, "Follow-up due today");
await phone.screenshot({ path: `${out}/career-full.png`, fullPage: true });
await pick(mine, "Offer");
await mine.getByText("Nothing with this status right now.").waitFor();
ok("career: list, counts, follow-ups and filters work and are saved");

for (const width of [390, 320]) {
  await phone.setViewportSize({ width, height: 800 });
  for (const path of ["/money", "/career"]) { await go(path); await noSideScroll(phone, `${path} at ${width}`); }
}
await phone.setViewportSize({ width: 1280, height: 900 });
for (const path of ["/money", "/career"]) {
  await go(path);
  await noSideScroll(phone, `${path} on desktop`);
  await phone.screenshot({ path: `${out}${path}-desktop.png`, fullPage: true });
}
ok("no sideways scrolling or emojis at 320px, 390px and desktop");
assert.deepEqual(problems, []);
ok("no browser errors and no requests to other companies");
await browser.close();
