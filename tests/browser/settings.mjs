// Walks through Settings and sends reminders to a stand-in for Resend. Nothing leaves this computer.
// Start the site with: RESEND_API_KEY=practice RESEND_URL=http://localhost:54399 npm start
// Usage: node tests/browser/settings.mjs <folder for screenshots>
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import http from "node:http";
import { base, browser, login, noSideScroll, ok, open, out, problems, sql } from "./helpers.mjs";

const inbox = [];
let answer = 200;
const resend = http.createServer(async (req, res) => {
  let body = "";
  for await (const part of req) body += part;
  inbox.push({ key: req.headers["idempotency-key"], auth: req.headers.authorization, ...JSON.parse(body) });
  res.writeHead(answer, { "content-type": "application/json" }).end(JSON.stringify(answer === 200 ? { id: "x" } : { message: "You can only send testing emails to your own email address" }));
}).listen(54399);
const until = async (check) => { for (let i = 0; i < 40; i++) { if (check()) return true; await new Promise((r) => setTimeout(r, 200)); } return false; };

const phone = await open({ width: 390, height: 844 });
await login(phone);
const saved = async () => { await phone.waitForTimeout(800); await phone.getByText("Saved", { exact: true }).last().waitFor(); };
const go = async (path) => { await phone.goto(base + path); await phone.waitForLoadState("networkidle"); };
const region = (name) => phone.getByRole("region", { name });

await go("/settings");
await phone.screenshot({ path: `${out}/settings.png`, fullPage: true });
const habits = region("My habits");
await habits.getByRole("button", { name: /^Morning walk/ }).click();
await habits.getByRole("switch", { name: "Essential" }).click();
await habits.getByText("Essentials (6)").waitFor();
await habits.getByRole("button", { name: "Done" }).click();
await habits.getByRole("button", { name: /^Scrolling under 2 hours/ }).click();
await habits.getByLabel("Habit", { exact: true }).fill("Scrolling under 1 hour");
await saved();
await habits.getByRole("button", { name: "Stop tracking" }).click();
await habits.getByText("No longer tracked (1)").waitFor();
await habits.getByRole("button", { name: "Add a habit" }).click();
await habits.getByLabel("Habit", { exact: true }).fill("Practise Spanish");
await habits.getByLabel("Life area").selectOption("Intellectual");
await habits.getByRole("button", { name: "Add habit" }).click();
await saved();
await go("/");
await phone.getByRole("button", { name: "Morning walk" }).waitFor();
assert.match(await region("My essentials").innerText(), /0 of 5/);
assert.equal(await phone.getByText("Scrolling under").count(), 0);
await phone.getByText("Bonus habits").click();
await phone.getByRole("button", { name: "Practise Spanish" }).waitFor();
ok("settings: habits can be edited, added, stopped and made essential, and Today follows");

await go("/settings");
const targets = region("My targets");
await targets.getByLabel("Stretch savings target (€)").fill("9000");
await targets.getByLabel("Applications each week").fill("none");
await targets.getByText("Not saved yet. Type a whole number").waitFor();
await targets.getByLabel("Internship deadline").fill("2027-05-15");
await saved();
await phone.getByRole("combobox", { name: "My timezone" }).selectOption("Europe/Madrid");
await saved();
await go("/settings");
assert.equal(await targets.getByLabel("Stretch savings target (€)").inputValue(), "9000.00");
assert.equal(await targets.getByLabel("Applications each week").inputValue(), "5");
assert.equal(await phone.getByRole("combobox", { name: "My timezone" }).inputValue(), "Europe/Madrid");
await go("/dashboard");
await region("My numbers").getByText("€6,200.00").waitFor();
await region("My numbers").getByText("until 15 May").waitFor();
ok("settings: targets and timezone are saved and used on the Dashboard");

await go("/settings");
const reminders = region("Email reminders");
assert.equal(await reminders.getByLabel("Time for Morning priorities").inputValue(), "06:15");
await reminders.getByLabel("Time for Evening reflection").selectOption("21:15");
await reminders.getByRole("switch", { name: "Sunday review" }).click();
await saved();
await go("/settings");
assert.equal(await reminders.getByLabel("Time for Evening reflection").inputValue(), "21:15");
assert.equal(await reminders.getByRole("switch", { name: "Sunday review" }).getAttribute("aria-checked"), "false");
await reminders.getByRole("button", { name: "Send me a test email" }).click();
await reminders.getByText("Sent. Look in your inbox").waitFor();
assert.deepEqual(inbox.at(-1).to, ["owner@example.com"]);
answer = 403;
await reminders.getByRole("button", { name: "Send me a test email" }).click();
await reminders.getByText("Resend only writes to the address you signed up with").waitFor();
ok("settings: reminders can be switched and timed, and the test email explains problems");

// The whole journey: the database notices a reminder is due, asks the site, and the site emails me.
inbox.length = 0;
sql(`update private.reminder_setup set site = 'http://host.docker.internal:3000'; delete from public.reminder_log;
  update public.reminder_settings set enabled = (kind = 'priorities'), send_at = date_bin('15 minutes', now() at time zone 'Europe/Madrid', '2000-01-01')::time`);
const tick = () => sql("select private.ask_site()", "postgres"); // what the schedule runs every 15 minutes
tick();
assert.ok(await until(() => inbox.length === 1), "the reminder did not arrive");
await new Promise((r) => setTimeout(r, 500));
assert.equal(sql("select count(*) from public.reminder_log where sent_at is null"), "1"); // refused, so not marked as sent
answer = 200;
sql("update public.reminder_log set claimed_at = now() - interval '11 minutes'");
tick();
assert.ok(await until(() => inbox.length === 2 && sql("select count(*) from public.reminder_log where sent_at is not null") === "1"));
assert.equal(inbox[0].key, inbox[1].key); // so Resend itself can never send it twice
sql("update public.reminder_log set claimed_at = now() - interval '11 minutes'");
tick();
await new Promise((r) => setTimeout(r, 1500));
assert.equal(inbox.length, 2);
assert.match(inbox[1].subject, /three priorities/);
assert.deepEqual(inbox[1].to, ["owner@example.com"]);
await go("/settings");
await reminders.getByText("Last sent").waitFor();
ok("reminders: a due reminder arrives, a failed one is tried again, and none is sent twice");

for (const headers of [{}, { "x-reminder-token": "guess" }])
  assert.equal((await fetch(`${base}/api/reminders`, { method: "POST", headers })).status, 404);
const stranger = await fetch(`${base}/api/reminders/test`, { method: "POST", redirect: "manual" });
assert.ok([307, 401].includes(stranger.status));
assert.equal(inbox.length, 2);
ok("strangers cannot make the site send anything");

const download = async (name) => {
  const [file] = await Promise.all([phone.waitForEvent("download"), phone.getByRole("button", { name }).click()]);
  return { name: file.suggestedFilename(), data: await readFile(await file.path()) };
};
const json = await download("Full backup (JSON)");
const { tables } = JSON.parse(json.data.toString());
assert.equal(Object.keys(tables).length, 15);
assert.equal(tables.goals.length, 48);
assert.equal(tables.habits.length, 15);
assert.ok(!json.data.toString().includes("user_id"));
const zip = await download("Spreadsheets (CSV)");
assert.match(zip.name, /-csv\.zip$/);
assert.equal(zip.data.subarray(0, 2).toString(), "PK");
ok("export: both downloads hold every table");

const manifest = await (await fetch(`${base}/manifest.webmanifest`)).json();
assert.equal(manifest.display, "standalone");
for (const { src } of [...manifest.icons, { src: "/apple-icon.png" }])
  assert.equal((await fetch(base + src, { redirect: "manual" })).headers.get("content-type"), "image/png");
assert.equal(await phone.locator('link[rel="manifest"]').count(), 1);
assert.equal(await phone.locator('link[rel="apple-touch-icon"]').count(), 1);
ok("the board can be added to a home screen");

for (const width of [390, 320]) {
  await phone.setViewportSize({ width, height: 800 });
  await go("/settings");
  await noSideScroll(phone, `settings at ${width}`);
}
await phone.setViewportSize({ width: 1280, height: 900 });
await go("/settings");
await noSideScroll(phone, "settings on desktop");
await phone.screenshot({ path: `${out}/settings-desktop.png`, fullPage: true });
assert.deepEqual(problems, []);
ok("no sideways scrolling, emojis, browser errors or requests to other companies");
await browser.close();
resend.close();
