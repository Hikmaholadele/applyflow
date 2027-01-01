import { expect, it } from "vitest";
import { formatDay, formatSalary } from "./format";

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
