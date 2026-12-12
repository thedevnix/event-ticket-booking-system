
import "dotenv/config";

import {
  describe,
  it,
  expect,
} from "vitest";

import express from "express";
import request from "supertest";
import jwt from "jsonwebtoken";

const authenticateToken = require("../src/middleware/auth.middleware");
const authorizeAdmin = require("../src/middleware/admin.middleware");

const app = express();

app.get(
  "/admin",
  authenticateToken,
  authorizeAdmin,
  (req, res) => {
    res.status(200).json({
      success: true,
      message: "Admin access granted",
    });
  }
);

describe("Admin Authorization Middleware", () => {
  it("should allow access to an admin", async () => {
    const token = jwt.sign(
      { userId: "admin123", role: "admin" },
      process.env.JWT_SECRET,
      { expiresIn: "1h" }
    );

    const response = await request(app)
      .get("/admin")
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body.message).toBe("Admin access granted");
  });

  it("should deny access to a normal user", async () => {
    const token = jwt.sign(
      { userId: "user123", role: "user" },
      process.env.JWT_SECRET,
      { expiresIn: "1h" }
    );

    const response = await request(app)
      .get("/admin")
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(403);
  });

  it("should reject requests without a token", async () => {
    const response = await request(app).get("/admin");

    expect(response.status).toBe(401);
  });
});
