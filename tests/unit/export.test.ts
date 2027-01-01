import { strFromU8, unzipSync } from "fflate";
import { expect, test } from "vitest";
import { toCsv, toCsvZip, toJson } from "@/lib/exportData";
import { REMINDERS, reminderEmail } from "@/lib/reminders";

test("spreadsheets keep commas, quotes, lines and money right", () => {
  expect(toCsv([{ day: "2027-01-05", description: 'Milk, "fresh"', amount_cents: 1205 }, { day: "2027-01-06", description: "two\nlines", amount_cents: 7 }]))
    .toBe('day,description,amount_euros\r\n2027-01-05,"Milk, ""fresh""",12.05\r\n2027-01-06,"two\nlines",0.07\r\n');
  expect(toCsv([{ a: null, b: "=SUM(A1)", c: false, d: -3 }])).toBe("a,b,c,d\r\n,'=SUM(A1),false,-3\r\n");
  expect(toCsv([])).toBe("");
});

test("the download holds every table", () => {
  const tables = { goals: [{ title: "Café €" }], applications: [] };
  const files = unzipSync(toCsvZip(tables));
  expect(Object.keys(files)).toEqual(["goals.csv", "applications.csv"]);
  expect(strFromU8(files["goals.csv"])).toContain("Café €");
  expect(JSON.parse(toJson(tables, "now"))).toMatchObject({ exported_at: "now", tables });
});

test("every reminder links to its page and to Settings", () => {
  for (const { kind, path } of REMINDERS) {
    const email = reminderEmail(kind, "https://board.example");
    for (const body of [email.text, email.html]) expect(body).toContain(`https://board.example${path}`);
    expect(email.html).toContain("https://board.example/settings");
    expect(email.html).not.toMatch(/<img|\p{Extended_Pictographic}/u); // nothing that tracks, no emojis
  }
});
