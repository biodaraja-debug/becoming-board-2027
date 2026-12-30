import { expect, test } from "vitest";
import { careerSummary, linkFor, weekStart, withStatus, type Application } from "@/lib/career";

const app = (part: Partial<Application>): Application => ({
  id: "x", organisation: "Lab", country: "", type: "Internship", status: "Applied", sent_on: null,
  follow_up_on: null, link: "", notes: "", created_at: "", ...part });

test("weeks start on Monday", () => {
  expect(weekStart("2027-01-01")).toBe("2026-12-28"); // a Friday
  expect(weekStart("2027-01-04")).toBe("2027-01-04"); // a Monday
  expect(weekStart("2027-01-10")).toBe("2027-01-04"); // a Sunday
});

test("sent this week counts Monday to today, and never anything still to apply", () => {
  const rows = [app({ sent_on: "2027-01-04" }), app({ sent_on: "2027-01-06" }), app({ sent_on: "2027-01-03" }),
    app({ sent_on: "2027-01-07" }), app({ sent_on: "2027-01-05", status: "To apply" }), app({})];
  expect(careerSummary(rows, "2027-01-06").sentThisWeek).toBe(2);
});

test("hosts are internships; follow-ups are due until an offer or rejection", () => {
  const due = { follow_up_on: "2027-01-06" };
  const rows = [app({ ...due, status: "To apply" }), app({ ...due, type: "Networking" }), app({ ...due, status: "Offer" }),
    app({ ...due, status: "Rejected" }), app({ follow_up_on: "2027-01-07" })];
  expect(careerSummary(rows, "2027-01-06")).toEqual({ sentThisWeek: 0, hosts: 4, followUpsDue: 2 });
});

test("moving on from To apply fills in the date sent once", () => {
  expect(withStatus(app({ status: "To apply" }), "Applied", "2027-01-06").sent_on).toBe("2027-01-06");
  expect(withStatus(app({ sent_on: "2027-01-02" }), "Interview", "2027-01-06").sent_on).toBe("2027-01-02");
  expect(withStatus(app({}), "To apply", "2027-01-06").sent_on).toBeNull();
});

test.each([
  ["https://lab.eu/jobs", "https://lab.eu/jobs"], ["lab.eu/jobs", "https://lab.eu/jobs"], ["a@lab.eu", "mailto:a@lab.eu"],
  ["Dr Rossi, by phone", null], ["javascript:alert(1)", null], ["", null],
])("%j becomes %j", (text, link) => expect(linkFor(text)).toBe(link));
