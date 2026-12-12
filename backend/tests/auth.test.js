
import "dotenv/config";

import { describe, it, expect, beforeAll, afterAll, afterEach } from "vitest";
import request from "supertest";
import mongoose from "mongoose";

import app from "../src/app.js";
import User from "../src/models/user.model.js";

beforeAll(async () => {
  await mongoose.connect(process.env.MONGO_URI);
});

afterEach(async () => {
  await User.deleteMany({});
});

afterAll(async () => {
  await mongoose.disconnect();
});

describe("User Registration API", () => {

  it("should register a new user successfully", async () => {
    const response = await request(app)
      .post("/api/auth/register")
      .send({
        name: "Nipun",
        email: "nipun@example.com",
        password: "password123",
      });

    expect(response.status).toBe(201);
    expect(response.body.success).toBe(true);

    const user = await User.findOne({
      email: "nipun@example.com",
    });

    expect(user).not.toBeNull();
    expect(user.name).toBe("Nipun");
  });

  it("should reject an invalid email", async () => {
    const response = await request(app)
      .post("/api/auth/register")
      .send({
        name: "Nipun",
        email: "invalid-email",
        password: "password123",
      });

    expect(response.status).toBe(400);
  });

  it("should reject a password shorter than 8 characters", async () => {
    const response = await request(app)
      .post("/api/auth/register")
      .send({
        name: "Nipun",
        email: "nipun@example.com",
        password: "123",
      });

    expect(response.status).toBe(400);
  });

  it("should reject duplicate email addresses", async () => {
    const userData = {
      name: "Nipun",
      email: "nipun@example.com",
      password: "password123",
    };

    await request(app)
      .post("/api/auth/register")
      .send(userData);

    const response = await request(app)
      .post("/api/auth/register")
      .send(userData);

    expect(response.status).toBe(409);
  });

  it("should store a hashed password, not plain text", async () => {
    const response = await request(app)
      .post("/api/auth/register")
      .send({
        name: "Nipun",
        email: "nipun@example.com",
        password: "password123",
      });

    const user = await User.findOne({
      email: "nipun@example.com",
    });

    expect(response.status).toBe(201);
    expect(user.password).not.toBe("password123");
  });

});
