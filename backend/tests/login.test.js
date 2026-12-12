
import "dotenv/config";

import {
  describe,
  it,
  expect,
  beforeAll,
  afterAll,
  afterEach,
  beforeEach,
} from "vitest";

import request from "supertest";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";

import app from "../src/app.js";
import User from "../src/models/user.model.js";

// Connect to MongoDB before running tests
beforeAll(async () => {
  await mongoose.connect(process.env.MONGO_URI);
});

// Create a fresh user before every test
beforeEach(async () => {
  const hashedPassword = await bcrypt.hash("password123", 12);

  await User.create({
    name: "Nipun",
    email: "nipun@example.com",
    password: hashedPassword,
  });
});

// Delete test users after every test
afterEach(async () => {
  await User.deleteMany({});
});

// Disconnect MongoDB after all tests
afterAll(async () => {
  await mongoose.disconnect();
});

describe("User Login API", () => {

  // Test 1: Login with correct credentials
  it("should login with valid credentials", async () => {
    const response = await request(app)
      .post("/api/auth/login")
      .send({
        email: "nipun@example.com",
        password: "password123",
      });

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.token).toBeDefined();
  });

  // Test 2: Reject incorrect password
  it("should reject an incorrect password", async () => {
    const response = await request(app)
      .post("/api/auth/login")
      .send({
        email: "nipun@example.com",
        password: "wrongpassword",
      });

    expect(response.status).toBe(401);
  });

  // Test 3: Reject unregistered email
  it("should reject an unregistered email", async () => {
    const response = await request(app)
      .post("/api/auth/login")
      .send({
        email: "unknown@example.com",
        password: "password123",
      });

    expect(response.status).toBe(401);
  });

});
