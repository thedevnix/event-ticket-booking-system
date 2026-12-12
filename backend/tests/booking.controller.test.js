
import "dotenv/config";

import {
  describe,
  it,
  expect,
  beforeAll,
  beforeEach,
  afterAll,
  afterEach,
  vi,
} from "vitest";

import express from "express";
import request from "supertest";
import mongoose from "mongoose";
import jwt from "jsonwebtoken";

const eventRoutes = require("../src/routes/event.routes");

const Event = require("../src/models/event.model");
const User = require("../src/models/user.model");
const Booking = require("../src/models/booking.model");

const app = express();

app.use(express.json());
app.use("/api/events", eventRoutes);

const createToken = (userId, role = "user") => {
  return jwt.sign(
    { userId: userId.toString(), role },
    process.env.JWT_SECRET,
    { expiresIn: "1h" }
  );
};

const validEvent = {
  eventCode: "EVTBOOK001",
  name: "Tech Conference 2027",
  venue: "Jaipur Convention Centre",
  category: "conference",
  date: "2027-06-15T10:00:00.000Z",
  ticketPrice: 1000,
  totalSeats: 100,
};

const createTestUser = async () => {
  return User.create({
    name: "Test User",
    email: "bookingtest@example.com",
    password: "hashedpassword123",
    role: "user",
  });
};

describe("Booking Controller", () => {
  let testUser;
  let testEvent;

  beforeAll(async () => {
    await mongoose.connect(process.env.MONGO_URI);
  });

  beforeEach(async () => {
    testUser = await createTestUser();
    testEvent = await Event.create(validEvent);
  });

  afterEach(async () => {
    vi.restoreAllMocks();

    await Booking.deleteMany({});
    await Event.deleteMany({});
    await User.deleteMany({});
  });

  afterAll(async () => {
    await mongoose.disconnect();
  });

  // SUCCESSFUL BOOKING
  it("should allow a user to book tickets", async () => {
    const response = await request(app)
      .post(`/api/events/${testEvent._id}/book`)
      .set("Authorization", `Bearer ${createToken(testUser._id)}`)
      .send({ tickets: 2 });

    expect(response.status).toBe(201);
    expect(response.body.success).toBe(true);

    const booking = await Booking.findOne({
      user: testUser._id,
      event: testEvent._id,
    });

    expect(booking).not.toBeNull();
    expect(booking.tickets).toBe(2);
    expect(booking.totalPrice).toBe(2000);
    expect(booking.status).toBe("confirmed");
  });

  // SEAT DEDUCTION
  it("should reduce available seats after booking", async () => {
    const response = await request(app)
      .post(`/api/events/${testEvent._id}/book`)
      .set("Authorization", `Bearer ${createToken(testUser._id)}`)
      .send({ tickets: 3 });

    expect(response.status).toBe(201);

    const updatedEvent = await Event.findById(testEvent._id);

    expect(updatedEvent.availableSeats).toBe(97);
    expect(updatedEvent.totalSeats).toBe(100);
  });

  // INSUFFICIENT SEATS
  it("should reject booking when requested tickets exceed available seats", async () => {
    await Event.findByIdAndUpdate(testEvent._id, {
      availableSeats: 2,
    });

    const response = await request(app)
      .post(`/api/events/${testEvent._id}/book`)
      .set("Authorization", `Bearer ${createToken(testUser._id)}`)
      .send({ tickets: 3 });

    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);

    const bookingCount = await Booking.countDocuments();

    expect(bookingCount).toBe(0);

    const updatedEvent = await Event.findById(testEvent._id);

    expect(updatedEvent.availableSeats).toBe(2);
  });

  // TRANSACTION ROLLBACK
  it("should restore seats when booking creation fails", async () => {
    const bookingCreateSpy = vi
      .spyOn(Booking, "create")
      .mockRejectedValueOnce(
        new Error("Simulated booking creation failure")
      );

    const response = await request(app)
      .post(`/api/events/${testEvent._id}/book`)
      .set("Authorization", `Bearer ${createToken(testUser._id)}`)
      .send({ tickets: 5 });

    expect(bookingCreateSpy).toHaveBeenCalled();
    expect(response.status).toBe(500);
    expect(response.body.success).toBe(false);

    const updatedEvent = await Event.findById(testEvent._id);

    expect(updatedEvent.availableSeats).toBe(100);
    expect(updatedEvent.totalSeats).toBe(100);

    const bookingCount = await Booking.countDocuments({
      user: testUser._id,
      event: testEvent._id,
    });

    expect(bookingCount).toBe(0);
  });

  // CONCURRENT BOOKING
  it("should prevent overselling when two users book simultaneously", async () => {
    const secondUser = await User.create({
      name: "Second Test User",
      email: "secondbookingtest@example.com",
      password: "hashedpassword123",
      role: "user",
    });

    // Set event inventory to only 5 seats.
    await Event.findByIdAndUpdate(testEvent._id, {
      $set: {
        totalSeats: 5,
        availableSeats: 5,
      },
    });

    // Both users attempt to book 4 tickets at the same time.
    const [firstResponse, secondResponse] = await Promise.all([
      request(app)
        .post(`/api/events/${testEvent._id}/book`)
        .set("Authorization", `Bearer ${createToken(testUser._id)}`)
        .send({ tickets: 4 }),

      request(app)
        .post(`/api/events/${testEvent._id}/book`)
        .set("Authorization", `Bearer ${createToken(secondUser._id)}`)
        .send({ tickets: 4 }),
    ]);

    const statuses = [
      firstResponse.status,
      secondResponse.status,
    ].sort((a, b) => a - b);

    // Exactly one booking should succeed.
    expect(statuses).toEqual([201, 400]);

    // Only one confirmed booking should exist.
    const bookings = await Booking.find({
      event: testEvent._id,
      status: "confirmed",
    });

    expect(bookings).toHaveLength(1);

    // Exactly 4 tickets should have been booked.
    const totalBookedTickets = bookings.reduce(
      (total, booking) => total + booking.tickets,
      0
    );

    expect(totalBookedTickets).toBe(4);

    // One seat should remain.
    const updatedEvent = await Event.findById(testEvent._id);

    expect(updatedEvent.totalSeats).toBe(5);
    expect(updatedEvent.availableSeats).toBe(1);
    expect(updatedEvent.availableSeats).toBeGreaterThanOrEqual(0);
  });

  // INVALID TICKET QUANTITY
  it("should reject booking when ticket quantity is zero", async () => {
    const response = await request(app)
      .post(`/api/events/${testEvent._id}/book`)
      .set("Authorization", `Bearer ${createToken(testUser._id)}`)
      .send({ tickets: 0 });

    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
  });

  it("should reject booking when ticket quantity is negative", async () => {
    const response = await request(app)
      .post(`/api/events/${testEvent._id}/book`)
      .set("Authorization", `Bearer ${createToken(testUser._id)}`)
      .send({ tickets: -2 });

    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
  });

  it("should reject decimal ticket quantities", async () => {
    const response = await request(app)
      .post(`/api/events/${testEvent._id}/book`)
      .set("Authorization", `Bearer ${createToken(testUser._id)}`)
      .send({ tickets: 1.5 });

    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
  });

  // PAST EVENT
  it("should reject booking for a past event", async () => {
    await Event.findByIdAndUpdate(testEvent._id, {
      date: new Date("2020-01-01T10:00:00.000Z"),
    });

    const response = await request(app)
      .post(`/api/events/${testEvent._id}/book`)
      .set("Authorization", `Bearer ${createToken(testUser._id)}`)
      .send({ tickets: 1 });

    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
  });

  // AUTHENTICATION
  it("should reject booking without an authentication token", async () => {
    const response = await request(app)
      .post(`/api/events/${testEvent._id}/book`)
      .send({ tickets: 1 });

    expect(response.status).toBe(401);
  });
});
