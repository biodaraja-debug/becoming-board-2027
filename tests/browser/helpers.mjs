// Shared by the browser tests: opening pages, logging in, and noticing problems.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { chromium } from "playwright-core";
export const out = process.argv[2], base = "http://localhost:3000", mailbox = "http://localhost:54324/api/v1";
export const browser = await chromium.launch({ executablePath: process.env.CHROMIUM ?? "/opt/pw-browsers/chromium" });
export const problems = [];
export const network = { off: false };
export const ok = (name) => console.log("✓", name);

export async function open(viewport, extra = {}) {
  const context = await browser.newContext({ viewport, timezoneId: "America/New_York", ...extra });
  const page = await context.newPage();
  page.setDefaultTimeout(8000);
  page.on("console", (m) => m.type() === "error" && !network.off && problems.push(m.text()));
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
export const askForMail = async (page) => {
  await fetch(`${mailbox}/messages`, { method: "DELETE" });
  await page.goto(`${base}/login`);
  await page.getByLabel("My email").fill("owner@example.com");
  await page.getByRole("button", { name: "Email me a login link" }).click();
  await page.getByText("a message is on its way").waitFor();
  return newestMail();
};
export const noSideScroll = async (page, name) => {
  assert.doesNotMatch(await page.locator("body").innerText(), /\p{Extended_Pictographic}/u, `${name} shows an emoji`);
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${name} scrolls sideways`);
};

export async function login(page) {
  const mail = await askForMail(page);
  await page.getByLabel("Code from the email").fill(mail.match(/<strong>(\d+)<\/strong>/)[1]);
  await page.getByRole("button", { name: "Open my board" }).click();
  await page.getByRole("heading", { name: "My Daily Becoming" }).waitFor();
}

/** Asks the practice database directly. */
export const sql = (query, user = "supabase_admin") => execFileSync("docker", ["exec", "-e", "PGPASSWORD=practice-only", "bb-db", "psql", "-h", "127.0.0.1",
  "-U", user, "-d", "postgres", "-v", "ON_ERROR_STOP=1", "-qAtc", query], { encoding: "utf8" }).trim();
