import { afterEach, describe, expect, it } from "vitest";
import { adminEmail, isAdminEmail, isAdminUser } from "./admin-identity";

describe("adminEmail", () => {
  afterEach(() => {
    delete process.env.ADMIN_EMAIL;
  });

  it("normalizes the configured admin email", () => {
    process.env.ADMIN_EMAIL = " ADMIN@EXAMPLE.COM ";

    expect(adminEmail()).toBe("admin@example.com");
  });

  it("returns an empty string when not configured", () => {
    delete process.env.ADMIN_EMAIL;

    expect(adminEmail()).toBe("");
  });
});

describe("isAdminEmail", () => {
  afterEach(() => {
    delete process.env.ADMIN_EMAIL;
  });

  it("matches emails without case sensitivity", () => {
    process.env.ADMIN_EMAIL = "admin@example.com";

    expect(isAdminEmail("ADMIN@EXAMPLE.COM")).toBe(true);
  });

  it("rejects other emails", () => {
    process.env.ADMIN_EMAIL = "admin@example.com";

    expect(isAdminEmail("user@example.com")).toBe(false);
  });
});

describe("isAdminUser", () => {
  afterEach(() => {
    delete process.env.ADMIN_EMAIL;
  });

  it("accepts a user with matching email and admin role", () => {
    process.env.ADMIN_EMAIL = "admin@example.com";

    expect(
      isAdminUser({ email: "admin@example.com", role: "admin" }),
    ).toBe(true);
  });

  it("rejects users without the admin role", () => {
    process.env.ADMIN_EMAIL = "admin@example.com";

    expect(
      isAdminUser({ email: "admin@example.com", role: "user" }),
    ).toBe(false);
  });
});