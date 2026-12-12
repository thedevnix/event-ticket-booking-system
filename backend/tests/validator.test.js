import { describe, it, expect } from "vitest";

const { registerSchema } = require("../src/validators/user.validator");

describe("Registration Validation", () => {
  it("should accept valid user data", () => {
    const result = registerSchema.safeParse({
      name: "Nipun",
      email: "nipun@example.com",
      password: "password123",
    });

    expect(result.success).toBe(true);
  });

  it("should reject invalid email", () => {
    const result = registerSchema.safeParse({
      name: "Nipun",
      email: "invalid-email",
      password: "password123",
    });

    expect(result.success).toBe(false);
  });

  it("should reject short password", () => {
    const result = registerSchema.safeParse({
      name: "Nipun",
      email: "nipun@example.com",
      password: "123",
    });

    expect(result.success).toBe(false);
  });
});