import { describe, expect, it } from "vitest";
import { validateCredentials } from "./credentials";

describe("validateCredentials", () => {
  it("normalizes email casing and surrounding whitespace", () => {
    expect(validateCredentials("  Person@Example.com  ", "a-secure-password")).toEqual({
      ok: true,
      value: { email: "person@example.com", password: "a-secure-password" },
    });
  });

  it("rejects malformed email addresses", () => {
    expect(validateCredentials("not-an-email", "a-secure-password")).toMatchObject({ ok: false });
  });

  it("enforces the supported password length", () => {
    expect(validateCredentials("person@example.com", "short")).toMatchObject({ ok: false });
    expect(validateCredentials("person@example.com", "x".repeat(73))).toMatchObject({ ok: false });
  });
});
