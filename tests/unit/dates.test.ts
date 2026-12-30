import { expect, test } from "vitest";
import { addDays, daysBetween, formatDay, isDay, monthStart, todayIn } from "@/lib/dates";

test("today depends on the timezone, not the server", () => {
  const lateEvening = new Date("2027-01-31T22:30:00Z");
  expect(todayIn("Europe/Athens", lateEvening)).toBe("2027-02-01");
  expect(todayIn("Europe/Madrid", lateEvening)).toBe("2027-01-31");
});

test("today is right in summer time too", () => {
  const night = new Date("2027-07-10T21:30:00Z");
  expect(todayIn("Europe/Athens", night)).toBe("2027-07-11");
  expect(todayIn("Europe/Madrid", night)).toBe("2027-07-10");
});

test("adding days never skips or repeats a day when the clocks change", () => {
  let day = "2027-01-01";
  const seen = new Set<string>();
  for (let i = 0; i < 365; i++, day = addDays(day, 1)) seen.add(day);
  expect(seen.size).toBe(365);
  expect(day).toBe("2028-01-01");
  expect(addDays("2027-03-28", 1)).toBe("2027-03-29");
  expect(addDays("2027-03-01", -1)).toBe("2027-02-28");
});

test("helpers", () => {
  expect(daysBetween("2026-12-30", "2027-04-30")).toBe(121); // same as the sheet
  expect(monthStart("2027-05-31")).toBe("2027-05-01");
  expect(formatDay("2027-01-01", { weekday: "long", day: "numeric", month: "long" })).toMatch(/^Friday,? 1 January$/);
  expect(isDay("2027-02-29")).toBe(false);
  expect(isDay("2027-02-28")).toBe(true);
});
