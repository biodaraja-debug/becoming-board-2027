// Walks through login and the Today page in a real browser, against the practice database.
// Usage: node tests/browser/today.mjs <folder for screenshots>
import assert from "node:assert/strict";
import { chromium } from "playwright-core";
const out = process.argv[2], base = "http://localhost:3000", mailbox = "http://localhost:54324/api/v1";
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM ?? "/opt/pw-browsers/chromium" });
const problems = [];
let offline = false;
const ok = (name) => console.log("✓", name);

async function open(viewport, extra = {}) {
  const context = await browser.newContext({ viewport, timezoneId: "America/New_York", ...extra });
  const page = await context.newPage();
  page.on("console", (m) => m.type() === "error" && !offline && problems.push(m.text()));
  page.on("pageerror", (e) => problems.push(String(e)));
  page.on("request", (r) => !/^(http:\/\/localhost|data:|blob:)/.test(r.url()) && problems.push("outside request " + r.url()));
  return page;
}
const newestMail = async () => {
  for (let i = 0; i < 20; i++) {
    const { messages } = await (await fetch(`${mailbox}/messages`)).json();
    if (messages.length) return (await (await fetch(`${mailbox}/message/${messages[0].ID}`)).json()).HTML;
    await new Promise((r) => setTimeout(r, 200));
  }
};
const askForMail = async (page) => {
  await fetch(`${mailbox}/messages`, { method: "DELETE" });
  await page.goto(`${base}/login`);
  await page.getByLabel("My email").fill("owner@example.com");
  await page.getByRole("button", { name: "Email me a login link" }).click();
  await page.getByText("a message is on its way").waitFor();
  return newestMail();
};
const noSideScroll = async (page, name) => {
  assert.doesNotMatch(await page.locator("body").innerText(), /\p{Extended_Pictographic}/u, `${name} shows an emoji`);
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${name} scrolls sideways`);
};

const phone = await open({ width: 390, height: 844 });
for (const path of ["/", "/more", "/money"]) {
  await phone.goto(base + path);
  assert.equal(new URL(phone.url()).pathname, "/login");
}
await phone.screenshot({ path: `${out}/login.png` });
ok("strangers only see the login page");

let mail = await askForMail(phone);
await phone.goto(mail.match(/href="([^"]+)"/)[1].replaceAll("&amp;", "&"));
await phone.getByRole("button", { name: "Open my board" }).click();
await phone.getByRole("heading", { name: "My Daily Becoming" }).waitFor();
ok("login by link");

const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Athens" }).format(new Date());
assert.equal(await phone.getByLabel("Pick a day").inputValue(), today);
ok("today uses the board's timezone, not the phone's");

const press = (name) => phone.getByRole("button", { name }).click();
const saved = () => phone.getByText("Saved", { exact: true }).waitFor();
const names = ["Morning prayer", "Write my 3", "most important", "Evening prayer", "Scrolling under"];
await phone.waitForLoadState("networkidle");
await phone.screenshot({ path: `${out}/today-empty.png`, fullPage: true });
await phone.locator("summary").click();
await press("Bible reading");
assert.match(await phone.locator("section").first().innerText(), /0 of 5/);
assert.equal(await phone.locator(".confetti").count(), 0);
for (const n of names) await press(n);
assert.ok(await phone.locator(".confetti").count() > 0);
await phone.waitForTimeout(700);
await phone.screenshot({ path: `${out}/celebration.png` });
await phone.getByLabel("Priority 1").fill("Email two internship hosts");
await phone.getByLabel("required courage").fill("I asked a professor for an introduction, even though my hands were shaking.");
await phone.waitForTimeout(800);
await saved();
await phone.reload();
await phone.getByText("All your essentials are done").waitFor();
assert.equal(await phone.getByLabel("Priority 1").inputValue(), "Email two internship hosts");
await phone.locator("summary").click();
await phone.screenshot({ path: `${out}/today-full.png`, fullPage: true });
ok("ticks and writing survive a reload; bonuses are not scored");

await press("Previous day");
await phone.getByText("Editing a past day").waitFor();
await press("Morning prayer");
await phone.waitForTimeout(300);
await saved();
await press("Back to today");
await phone.getByText("5 of 5").waitFor();
await press("Previous day");
await phone.getByText("1 of 5").waitFor();
ok("past days can be edited separately");

offline = true;
await phone.route("**/rest/v1/**", (r) => (r.request().method() === "GET" ? r.continue() : r.abort()));
await phone.getByLabel("learn about myself").fill("Words typed while offline");
await phone.getByText("Not saved yet").waitFor();
await phone.screenshot({ path: `${out}/not-saved.png` });
await phone.reload();
await press("Previous day");
await phone.waitForFunction(() => document.querySelector("#learned")?.value === "Words typed while offline");
await phone.unroute("**/rest/v1/**");
await press("Try now");
await saved();
offline = false;
await phone.reload();
await press("Previous day");
await phone.waitForFunction(() => document.querySelector("#learned")?.value === "Words typed while offline");
ok("a failed save warns me, keeps my words through a reload, then saves");

for (const [path, name] of [["/", "Today"], ["/more", "More"], ["/money", "Money"]]) {
  await phone.goto(base + path);
  await phone.waitForLoadState("networkidle");
  await noSideScroll(phone, name);
  if (path !== "/") await phone.screenshot({ path: `${out}/${name.toLowerCase()}.png` });
}
await phone.setViewportSize({ width: 320, height: 640 });
await phone.goto(base);
await phone.getByText("My essentials").waitFor();
await noSideScroll(phone, "Today at 320px");
ok("no sideways scrolling");

const desktop = await open({ width: 1280, height: 900 }, { reducedMotion: "reduce" });
mail = await askForMail(desktop);
await desktop.getByLabel("Code from the email").fill(mail.match(/<strong>(\d+)<\/strong>/)[1]);
await desktop.getByRole("button", { name: "Open my board" }).click();
await desktop.getByText("5 of 5").waitFor();
await desktop.getByRole("button", { name: "Morning prayer" }).click();
await desktop.getByRole("button", { name: "Morning prayer" }).click();
assert.equal(await desktop.locator(".confetti").first().isVisible(), false);
await noSideScroll(desktop, "Desktop");
await desktop.screenshot({ path: `${out}/desktop.png`, fullPage: true });
await desktop.goto(`${base}/more`);
await desktop.getByRole("button", { name: "Sign out" }).click();
await desktop.getByLabel("My email").waitFor();
await desktop.goto(base);
assert.equal(new URL(desktop.url()).pathname, "/login");
ok("login by code, reduced motion, and sign out");

const page = await fetch(`${base}/login`);
assert.match(page.headers.get("x-robots-tag"), /noindex/);
assert.match(await (await fetch(`${base}/robots.txt`)).text(), /Disallow: \//);
ok("search engines are blocked");
assert.deepEqual(problems, []);
ok("no browser errors and no requests to other companies");
await browser.close();
