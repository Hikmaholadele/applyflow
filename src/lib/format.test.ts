import { expect, it } from "vitest";
import { formatDay, formatSalary, phoneLink, plural } from "./format";

it("shows a calendar day as it was entered", () => {
  expect(formatDay("2027-01-31")).toBe("31 Jan 2027");
});

it.each([
  [50000, 60000, "USD 50,000 to USD 60,000"],
  [50000, null, "From USD 50,000"],
  [null, 60000, "Up to USD 60,000"],
  [0, 60000, "USD 0 to USD 60,000"],
  [50000, 50000, "USD 50,000"],
  [null, null, null],
])("formats a salary from %s to %s", (salaryMin, salaryMax, expected) => {
  expect(formatSalary({ salaryMin, salaryMax, salaryCurrency: "USD" })).toBe(expected);
});

it("counts things", () => {
  expect([0, 1, 1200].map((n) => plural(n, "contact"))).toEqual(["0 contacts", "1 contact", "1,200 contacts"]);
});

it.each([
  ["+234 800 000-0000", "tel:+2348000000000"],
  ["+44 (0)20 7946 0000", "tel:+442079460000"],
  ["(020) 7946 0000 ext. 12", "tel:02079460000"],
  ["ext. 12", null],
])("makes a link to call %s", (phone, link) => expect(phoneLink(phone)).toBe(link));
