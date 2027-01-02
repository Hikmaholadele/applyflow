import { expect, it } from "vitest";
import { backUrl, originOf } from "./back";

const id = "0b6a3f0e-2c0d-4a52-9a3c-4f5f0a1f7f11";

it("returns to where the contact was opened", () => {
  expect(backUrl(originOf({ application: id }))).toBe(`/applications/${id}`);
  expect(backUrl(originOf({ company: id }))).toBe(`/companies/${id}`);
  expect(backUrl(originOf({}))).toBe("/contacts");
});

it("only returns to pages of the app", () => {
  for (const bad of ["//evil.example", "../sign-in", [id, id]]) {
    expect(backUrl(originOf({ application: bad, company: bad }))).toBe("/contacts");
  }
  // An action receives this from the browser, which can send anything.
  expect(backUrl({ application: "/../../evil" })).toBe("/contacts");
});
