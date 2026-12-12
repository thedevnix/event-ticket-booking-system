
import "dotenv/config";

import {
  describe,
  it,
  expect,
  beforeAll,
  beforeEach,
  afterAll,
  afterEach,
} from "vitest";

import express from "express";
import request from "supertest";
import mongoose from "mongoose";
import jwt from "jsonwebtoken";

const bookingRoutes = require("../src/routes/booking.routes");

const User = require("../src/models/user.model");
const Event = require("../src/models/event.model");
const Booking = require("../src/models/booking.model");

const app = express();

app.use(express.json());
app.use("/api/bookings", bookingRoutes);

const createToken = (userId, role = "user") => {
  return jwt.sign(
    { userId: userId.toString(), role },
    process.env.JWT_SECRET,
    { expiresIn: "1h" }
  );
};

describe("Booking History and Cancellation", () => {
  let testUser;
  let anotherUser;
  let testEvent;
  let testBooking;

  beforeAll(async () => {
    await mongoose.connect(process.env.MONGO_URI);
  });

  beforeEach(async () => {
    testUser = await User.create({
      name: "Test User",
      email: "historytest@example.com",
      password: "hashedpassword123",
      role: "user",
    });

    anotherUser = await User.create({
      name: "Another User",
      email: "anotheruser@example.com",
      password: "hashedpassword123",
      role: "user",
    });

    testEvent = await Event.create({
      eventCode: "EVTHISTORY001",
      name: "Tech Conference 2027",
      venue: "Jaipur Convention Centre",
      category: "conference",
      date: new Date("2027-06-15T10:00:00.000Z"),
      ticketPrice: 1000,
      totalSeats: 100,
      availableSeats: 98,
    });

    testBooking = await Booking.create({
      user: testUser._id,
      event: testEvent._id,
      tickets: 2,
      ticketPriceAtBooking: 1000,
      totalPrice: 2000,
      status: "confirmed",
    });
  });

  afterEach(async () => {
    await Booking.deleteMany({});
    await Event.deleteMany({});
    await User.deleteMany({});
  });

  afterAll(async () => {
    await mongoose.disconnect();
  });

  // TEST 1: Get user's bookings
  it("should return bookings belonging to the logged-in user", async () => {
    const response = await request(app)
      .get("/api/bookings/me")
      .set(
        "Authorization",
        `Bearer ${createToken(testUser._id)}`
      );

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.bookings).toHaveLength(1);
    expect(response.body.bookings[0].tickets).toBe(2);
    expect(response.body.bookings[0].ticketPriceAtBooking).toBe(1000);
    expect(response.body.bookings[0].totalPrice).toBe(2000);
  });

  // TEST 2: Do not return another user's bookings
  it("should not return bookings belonging to another user", async () => {
    const response = await request(app)
      .get("/api/bookings/me")
      .set(
        "Authorization",
        `Bearer ${createToken(anotherUser._id)}`
      );

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.bookings).toHaveLength(0);
  });

  // TEST 3: Reject request without authentication
  it("should reject booking history request without a token", async () => {
    const response = await request(app)
      .get("/api/bookings/me");

    expect(response.status).toBe(401);
  });

  // TEST 4: Preserve original ticket price in booking history
  it("should preserve the original ticket price when event price changes", async () => {
    await Event.findByIdAndUpdate(testEvent._id, {
      ticketPrice: 1500,
    });

    const response = await request(app)
      .get("/api/bookings/me")
      .set(
        "Authorization",
        `Bearer ${createToken(testUser._id)}`
      );

    expect(response.status).toBe(200);
    expect(response.body.bookings).toHaveLength(1);

    expect(response.body.bookings[0].ticketPriceAtBooking).toBe(1000);
    expect(response.body.bookings[0].totalPrice).toBe(2000);
  });

  // TEST 5: Cancel booking and restore seats
  it("should allow the owner to cancel a booking and restore seats", async () => {
    const response = await request(app)
      .post(`/api/bookings/${testBooking._id}/cancel`)
      .set(
        "Authorization",
        `Bearer ${createToken(testUser._id)}`
      );

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);

    const cancelledBooking = await Booking.findById(
      testBooking._id
    );

    const updatedEvent = await Event.findById(testEvent._id);

    expect(cancelledBooking.status).toBe("cancelled");
    expect(updatedEvent.availableSeats).toBe(100);
  });

  // TEST 6: Only booking owner can cancel
  it("should prevent another user from cancelling the booking", async () => {
    const response = await request(app)
      .post(`/api/bookings/${testBooking._id}/cancel`)
      .set(
        "Authorization",
        `Bearer ${createToken(anotherUser._id)}`
      );

    expect(response.status).toBe(403);
    expect(response.body.success).toBe(false);
  });

  // TEST 7: Prevent double cancellation
  it("should reject cancellation of an already cancelled booking", async () => {
    testBooking.status = "cancelled";
    await testBooking.save();

    const response = await request(app)
      .post(`/api/bookings/${testBooking._id}/cancel`)
      .set(
        "Authorization",
        `Bearer ${createToken(testUser._id)}`
      );

    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
  });

  // TEST 8: Prevent cancellation after event starts
  it("should reject cancellation after the event has started", async () => {
    await Event.findByIdAndUpdate(testEvent._id, {
      date: new Date("2020-01-01T10:00:00.000Z"),
    });

    const response = await request(app)
      .post(`/api/bookings/${testBooking._id}/cancel`)
      .set(
        "Authorization",
        `Bearer ${createToken(testUser._id)}`
      );

    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
  });

  // TEST 9: Reject cancellation without authentication
  it("should reject cancellation without an authentication token", async () => {
    const response = await request(app)
      .post(`/api/bookings/${testBooking._id}/cancel`);

    expect(response.status).toBe(401);
  });

  // TEST 10: Prevent concurrent cancellation
  it("should prevent seats from being restored twice during concurrent cancellation", async () => {
    const [firstResponse, secondResponse] = await Promise.all([
      request(app)
        .post(`/api/bookings/${testBooking._id}/cancel`)
        .set(
          "Authorization",
          `Bearer ${createToken(testUser._id)}`
        ),

      request(app)
        .post(`/api/bookings/${testBooking._id}/cancel`)
        .set(
          "Authorization",
          `Bearer ${createToken(testUser._id)}`
        ),
    ]);

    const statuses = [
      firstResponse.status,
      secondResponse.status,
    ].sort((a, b) => a - b);

    expect(statuses).toEqual([200, 400]);

    const cancelledBooking = await Booking.findById(
      testBooking._id
    );

    expect(cancelledBooking.status).toBe("cancelled");

    const updatedEvent = await Event.findById(testEvent._id);

    expect(updatedEvent.totalSeats).toBe(100);
    expect(updatedEvent.availableSeats).toBe(100);
  });
});
