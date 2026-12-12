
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

const app = express();

// Protected test route
app.get("/protected", authenticateToken, (req, res) => {
  res.status(200).json({
    success: true,
    user: req.user,
  });
});

describe("JWT Authentication Middleware", () => {

  it("should reject request without a token", async () => {
    const response = await request(app).get("/protected");

    expect(response.status).toBe(401);
  });

  it("should reject an invalid token", async () => {
    const response = await request(app)
      .get("/protected")
      .set("Authorization", "Bearer invalid-token");

    expect(response.status).toBe(401);
  });

  it("should allow request with a valid token", async () => {
    const token = jwt.sign(
      {
        userId: "user123",
        role: "user",
      },
      process.env.JWT_SECRET,
      {
        expiresIn: "1h",
      }
    );

    const response = await request(app)
      .get("/protected")
      .set("Authorization", `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.user.userId).toBe("user123");
  });

});
