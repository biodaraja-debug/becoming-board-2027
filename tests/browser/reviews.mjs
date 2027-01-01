// Walks through Weekly, Monthly and the Dashboard in a real browser, against the practice database.
// Usage: node tests/browser/reviews.mjs <folder for screenshots>
import assert from "node:assert/strict";
import { base, browser, login, network, noSideScroll, ok, open, out, problems, sql } from "./helpers.mjs";

const phone = await open({ width: 390, height: 844 });
await login(phone);
const saved = () => phone.getByText("Saved", { exact: true }).last().waitFor();
const go = async (path) => { await phone.goto(base + path); await phone.waitForLoadState("networkidle"); };
const has = (locator, text) => locator.filter({ hasText: text }).first().waitFor();
const region = (name) => phone.getByRole("region", { name });

await go("/dashboard");
const numbers = region("My numbers");
for (const text of ["€2,800.00", "€5,200.00", "€0.00"]) await has(numbers, text);
await has(phone.locator("main"), "Overdue: 31 Dec 2026");
await has(phone.locator("main"), "Your spending will show here once you log it in Money.");
await phone.screenshot({ path: `${out}/dashboard-empty.png`, fullPage: true });
ok("dashboard: a new board matches the sheet, with friendly empty charts");

await go("/weekly");
await has(phone.locator("main"), "0 of 10");
for (const name of ["Progress to my savings target", "Friends or something fun"]) await phone.getByRole("button", { name }).click();
await has(phone.locator("main"), "2 of 10");
await phone.getByLabel("Win 1").fill("I asked for help");
await phone.waitForTimeout(900);
await saved();
network.off = true;
await phone.route("**/rest/v1/**", (r) => (r.request().method() === "GET" ? r.continue() : r.abort()));
await phone.getByLabel("What did I fail to do, and why?").fill("I skipped a walk.");
await phone.getByText("Not saved yet.").waitFor();
await go("/weekly");
await phone.unroute("**/rest/v1/**");
await phone.getByRole("button", { name: "Try now" }).click();
await saved();
network.off = false;
await go("/weekly");
await has(phone.locator("main"), "2 of 10");
assert.equal(await phone.getByLabel("Win 1").inputValue(), "I asked for help");
assert.equal(await phone.getByLabel("What did I fail to do, and why?").inputValue(), "I skipped a walk.");
await has(region("My weeks"), "2 of 10");
await phone.screenshot({ path: `${out}/weekly.png`, fullPage: true });
ok("weekly: answers, score and writing survive a failed save and a reload");

await go("/monthly");
await has(phone.locator("header"), "January");
await phone.getByText("Your trend will appear once you have rated a month.").waitFor();
const rate = (area, rating) => phone.getByRole("group", { name: new RegExp(`^${area}:`) }).locator("label").filter({ hasText: String(rating) }).click();
await rate("Financial", 5);
await rate("Health", 2);
await has(region("My ratings"), "3.5");
await rate("Social", 4);
await phone.getByRole("button", { name: "Clear Social" }).click();
await has(region("My ratings"), "3.5");
await phone.getByLabel("Notes & next milestones").fill("Send five letters");
await phone.waitForTimeout(900);
await saved();
await go("/monthly");
await has(region("My ratings"), "3.5");
assert.equal(await phone.getByLabel("Notes & next milestones").inputValue(), "Send five letters");
await region("My year so far").getByRole("combobox").selectOption("Health");
await phone.getByText("See the numbers").click();
assert.match(await region("My year so far").getByRole("table").innerText(), /Health\s+January\s+2/);
await phone.screenshot({ path: `${out}/monthly.png`, fullPage: true });
ok("monthly: ratings, average, notes and trend are right and saved");

// Log a little of everything, then see it on the Dashboard.
await go("/");
for (const name of ["Morning prayer", "Write my 3 priorities"]) await phone.getByRole("button", { name }).click();
await phone.getByText("Bonus habits").click();
await phone.getByRole("button", { name: "Morning walk" }).click();
await saved();
// Enough varied entries to fill every chart.
sql(`with me as (select id from auth.users), spent as (
    insert into public.transactions (user_id, day, category, direction, amount_cents)
    select id, date '2027-01-01', c, 'Out', 30000 - (n - 1) * 2600 from me, unnest(array['Rent & utilities','Food & transport','Phone bill','iPhone payment',
      'Clothing','Personal care','Leisure & social','Visa & documents','Emergency','Other expense']) with ordinality x(c, n)
    union all select id, date '2027-01-01', 'Remote work', 'In', 200000 from me)
  insert into public.applications (user_id, organisation, type, status)
  select id, 'Lab ' || n, 'Internship', s from me, unnest(array['To apply','Applied','Applied','Followed up','Interview','Offer','Rejected']) with ordinality x(s, n)`);
await go("/dashboard");
await has(numbers, "€2,000.00");
await has(numbers, "€2,970.00");
await has(phone.locator("main"), "Rent & utilities: €300.00");
await has(phone.locator("main"), "Spiritual: 1");
await has(phone.locator("main"), "Health: 1");
await has(phone.locator("main"), "Applied: 2");
assert.match(await numbers.innerText(), /Applications sent\s+6/);
await phone.screenshot({ path: `${out}/dashboard.png`, fullPage: true });
ok("dashboard: all six charts add up to what was logged");

for (const width of [390, 320]) {
  await phone.setViewportSize({ width, height: 800 });
  for (const path of ["/dashboard", "/weekly", "/monthly", "/more"]) { await go(path); await noSideScroll(phone, `${path} at ${width}`); }
}
await phone.setViewportSize({ width: 1280, height: 900 });
for (const path of ["/dashboard", "/weekly", "/monthly"]) {
  await go(path);
  await noSideScroll(phone, `${path} on desktop`);
  await phone.screenshot({ path: `${out}${path}-desktop.png`, fullPage: true });
}
ok("no sideways scrolling or emojis at 320px, 390px and desktop");
assert.deepEqual(problems, []);
ok("no browser errors and no requests to other companies");
await browser.close();
