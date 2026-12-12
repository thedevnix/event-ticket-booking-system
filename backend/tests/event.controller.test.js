
import "dotenv/config";

import {
  describe,
  it,
  expect,
  beforeAll,
  afterAll,
  afterEach,
} from "vitest";

import express from "express";
import request from "supertest";
import mongoose from "mongoose";
import jwt from "jsonwebtoken";

const eventRoutes = require("../src/routes/event.routes");
const Event = require("../src/models/event.model");
const Booking = require("../src/models/booking.model");

const app = express();

app.use(express.json());
app.use("/api/events", eventRoutes);

// Generate a future date dynamically.
const futureDate = (days = 60) => {
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000);
};

// Generate a past date dynamically.
const pastDate = (days = 10) => {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000);
};

const createToken = (role = "admin") => {
  return jwt.sign(
    { userId: `${role}123`, role },
    process.env.JWT_SECRET,
    { expiresIn: "1h" }
  );
};

const validEvent = {
  eventCode: "EVT001",
  name: "Tech Conference",
  venue: "Jaipur Convention Centre",
  category: "conference",
  date: futureDate().toISOString(),
  ticketPrice: 999,
  totalSeats: 500,
};

describe("Event Controller", () => {
  beforeAll(async () => {
    await mongoose.connect(process.env.MONGO_URI);
    await Booking.deleteMany({});
    await Event.deleteMany({});
  });

  afterEach(async () => {
    await Booking.deleteMany({});
    await Event.deleteMany({});
  });

  afterAll(async () => {
    await mongoose.disconnect();
  });

  // ==========================================
  // CREATE EVENT
  // ==========================================

  it("should allow admin to create an event", async () => {
    const response = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${createToken("admin")}`)
      .send(validEvent);

    expect(response.status).toBe(201);
    expect(response.body.success).toBe(true);

    const event = await Event.findOne({
      eventCode: "EVT001",
    });

    expect(event).not.toBeNull();
    expect(event.name).toBe("Tech Conference");
  });

  it("should deny event creation to a normal user", async () => {
    const response = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${createToken("user")}`)
      .send(validEvent);

    expect(response.status).toBe(403);
  });

  it("should reject event creation without a token", async () => {
    const response = await request(app)
      .post("/api/events")
      .send(validEvent);

    expect(response.status).toBe(401);
  });

  it("should reject duplicate event codes", async () => {
    await Event.create(validEvent);

    const response = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${createToken("admin")}`)
      .send(validEvent);

    expect(response.status).toBe(409);
  });

  it("should reject creating an event with a past date", async () => {
    const response = await request(app)
      .post("/api/events")
      .set("Authorization", `Bearer ${createToken("admin")}`)
      .send({
        ...validEvent,
        eventCode: "EVT_PAST",
        date: pastDate().toISOString(),
      });

    expect(response.status).toBe(400);

    const event = await Event.findOne({
      eventCode: "EVT_PAST",
    });

    expect(event).toBeNull();
  });

  // ==========================================
  // GET UPCOMING EVENTS
  // ==========================================

  it("should return upcoming events", async () => {
    await Event.create([
      {
        ...validEvent,
        eventCode: "EVT002",
        date: futureDate(60),
      },
      {
        ...validEvent,
        eventCode: "EVT003",
        date: pastDate(),
      },
    ]);

    const response = await request(app)
      .get("/api/events")
      .set("Authorization", `Bearer ${createToken("user")}`);

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.events).toHaveLength(1);
    expect(response.body.events[0].eventCode).toBe("EVT002");
  });

  // ==========================================
  // UPDATE EVENT
  // ==========================================

  it("should allow admin to update an event", async () => {
    const event = await Event.create(validEvent);

    const response = await request(app)
      .put(`/api/events/${event._id}`)
      .set("Authorization", `Bearer ${createToken("admin")}`)
      .send({
        name: "Updated Tech Conference",
      });

    expect(response.status).toBe(200);

    const updatedEvent = await Event.findById(event._id);

    expect(updatedEvent.name).toBe("Updated Tech Conference");
  });

  it("should reject updating an event with a past date", async () => {
    const event = await Event.create(validEvent);

    const response = await request(app)
      .put(`/api/events/${event._id}`)
      .set("Authorization", `Bearer ${createToken("admin")}`)
      .send({
        date: pastDate().toISOString(),
      });

    expect(response.status).toBe(400);

    const unchangedEvent = await Event.findById(event._id);

    expect(new Date(unchangedEvent.date).getTime()).toBe(
      new Date(validEvent.date).getTime()
    );
  });

  it("should reject an update with an empty request body", async () => {
    const event = await Event.create(validEvent);

    const response = await request(app)
      .put(`/api/events/${event._id}`)
      .set("Authorization", `Bearer ${createToken("admin")}`)
      .send({});

    expect(response.status).toBe(400);
  });

  it("should reject updating an event with an invalid ID", async () => {
    const response = await request(app)
      .put("/api/events/invalid-event-id")
      .set("Authorization", `Bearer ${createToken("admin")}`)
      .send({
        name: "Updated Event",
      });

    expect(response.status).toBe(400);
  });

  it("should increase available seats when total seats increase", async () => {
    const event = await Event.create(validEvent);

    // Simulate 50 booked seats.
    await Event.findByIdAndUpdate(event._id, {
      $set: { availableSeats: 450 },
    });

    const response = await request(app)
      .put(`/api/events/${event._id}`)
      .set("Authorization", `Bearer ${createToken("admin")}`)
      .send({
        totalSeats: 600,
      });

    expect(response.status).toBe(200);

    const updatedEvent = await Event.findById(event._id);

    expect(updatedEvent.totalSeats).toBe(600);
    expect(updatedEvent.availableSeats).toBe(550);
  });

  it("should decrease available seats when total seats decrease", async () => {
    const event = await Event.create(validEvent);

    // Simulate 50 booked seats.
    await Event.findByIdAndUpdate(event._id, {
      $set: { availableSeats: 450 },
    });

    const response = await request(app)
      .put(`/api/events/${event._id}`)
      .set("Authorization", `Bearer ${createToken("admin")}`)
      .send({
        totalSeats: 480,
      });

    expect(response.status).toBe(200);

    const updatedEvent = await Event.findById(event._id);

    expect(updatedEvent.totalSeats).toBe(480);
    expect(updatedEvent.availableSeats).toBe(430);
  });

  it("should reject total seats below already booked seats", async () => {
    const event = await Event.create(validEvent);

    // Simulate 50 booked seats.
    await Event.findByIdAndUpdate(event._id, {
      $set: { availableSeats: 450 },
    });

    const response = await request(app)
      .put(`/api/events/${event._id}`)
      .set("Authorization", `Bearer ${createToken("admin")}`)
      .send({
        totalSeats: 49,
      });

    expect(response.status).toBe(400);

    const unchangedEvent = await Event.findById(event._id);

    expect(unchangedEvent.totalSeats).toBe(500);
    expect(unchangedEvent.availableSeats).toBe(450);
  });

  it("should allow total seats to equal already booked seats", async () => {
    const event = await Event.create(validEvent);

    // Simulate all but 50 seats as booked.
    await Event.findByIdAndUpdate(event._id, {
      $set: { availableSeats: 450 },
    });

    const response = await request(app)
      .put(`/api/events/${event._id}`)
      .set("Authorization", `Bearer ${createToken("admin")}`)
      .send({
        totalSeats: 50,
      });

    expect(response.status).toBe(200);

    const updatedEvent = await Event.findById(event._id);

    expect(updatedEvent.totalSeats).toBe(50);
    expect(updatedEvent.availableSeats).toBe(0);
  });

  // ==========================================
  // DELETE EVENT
  // ==========================================

  it("should allow admin to delete an event", async () => {
    const event = await Event.create(validEvent);

    const response = await request(app)
      .delete(`/api/events/${event._id}`)
      .set("Authorization", `Bearer ${createToken("admin")}`);

    expect(response.status).toBe(200);

    const deletedEvent = await Event.findById(event._id);

    expect(deletedEvent).toBeNull();
  });

  it("should reject deleting an event with an invalid ID", async () => {
    const response = await request(app)
      .delete("/api/events/invalid-event-id")
      .set("Authorization", `Bearer ${createToken("admin")}`);

    expect(response.status).toBe(400);
  });

  it("should prevent deleting an event that has booking history", async () => {
    const event = await Event.create(validEvent);

    await Booking.create({
      user: new mongoose.Types.ObjectId(),
      event: event._id,
      tickets: 1,
      ticketPriceAtBooking: event.ticketPrice,
      totalPrice: event.ticketPrice,
      status: "confirmed",
    });

    const response = await request(app)
      .delete(`/api/events/${event._id}`)
      .set("Authorization", `Bearer ${createToken("admin")}`);

    expect(response.status).toBe(409);
    expect(response.body.success).toBe(false);
    expect(await Event.findById(event._id)).not.toBeNull();
  });

  // ==========================================
  // ADD SEATS
  // ==========================================

  it("should allow admin to add seats to an event", async () => {
    const event = await Event.create(validEvent);

    const response = await request(app)
      .post(`/api/events/${event._id}/add-seats`)
      .set("Authorization", `Bearer ${createToken("admin")}`)
      .send({
        seats: 100,
      });

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);

    const updatedEvent = await Event.findById(event._id);

    expect(updatedEvent.totalSeats).toBe(600);
    expect(updatedEvent.availableSeats).toBe(600);
  });

  it("should deny adding seats to a normal user", async () => {
    const event = await Event.create(validEvent);

    const response = await request(app)
      .post(`/api/events/${event._id}/add-seats`)
      .set("Authorization", `Bearer ${createToken("user")}`)
      .send({
        seats: 100,
      });

    expect(response.status).toBe(403);
  });

  it("should reject adding seats without authentication", async () => {
    const event = await Event.create(validEvent);

    const response = await request(app)
      .post(`/api/events/${event._id}/add-seats`)
      .send({
        seats: 100,
      });

    expect(response.status).toBe(401);
  });

  it("should reject zero seats", async () => {
    const event = await Event.create(validEvent);

    const response = await request(app)
      .post(`/api/events/${event._id}/add-seats`)
      .set("Authorization", `Bearer ${createToken("admin")}`)
      .send({
        seats: 0,
      });

    expect(response.status).toBe(400);
  });

  it("should reject negative seats", async () => {
    const event = await Event.create(validEvent);

    const response = await request(app)
      .post(`/api/events/${event._id}/add-seats`)
      .set("Authorization", `Bearer ${createToken("admin")}`)
      .send({
        seats: -10,
      });

    expect(response.status).toBe(400);
  });

  it("should reject decimal seat quantities", async () => {
    const event = await Event.create(validEvent);

    const response = await request(app)
      .post(`/api/events/${event._id}/add-seats`)
      .set("Authorization", `Bearer ${createToken("admin")}`)
      .send({
        seats: 10.5,
      });

    expect(response.status).toBe(400);
  });

  it("should reject adding seats when capacity would exceed the safe integer limit", async () => {
    const event = await Event.create({
      ...validEvent,
      eventCode: "EVT999",
      totalSeats: Number.MAX_SAFE_INTEGER,
      availableSeats: Number.MAX_SAFE_INTEGER,
    });

    const response = await request(app)
      .post(`/api/events/${event._id}/add-seats`)
      .set("Authorization", `Bearer ${createToken("admin")}`)
      .send({ seats: 1 });

    expect(response.status).toBe(400);

    const unchangedEvent = await Event.findById(event._id);

    expect(unchangedEvent.totalSeats).toBe(Number.MAX_SAFE_INTEGER);
    expect(unchangedEvent.availableSeats).toBe(Number.MAX_SAFE_INTEGER);
  });

  it("should return 404 when the event does not exist", async () => {
    const eventId = new mongoose.Types.ObjectId();

    const response = await request(app)
      .post(`/api/events/${eventId}/add-seats`)
      .set("Authorization", `Bearer ${createToken("admin")}`)
      .send({
        seats: 100,
      });

    expect(response.status).toBe(404);
  });

  // ==========================================
  // SEARCH EVENTS BY NAME
  // ==========================================

  it("should search events by name", async () => {
    await Event.create([
      {
        ...validEvent,
        eventCode: "EVT101",
        name: "JavaScript Conference",
      },
      {
        ...validEvent,
        eventCode: "EVT102",
        name: "Rock Music Concert",
      },
    ]);

    const response = await request(app)
      .get("/api/events/search?name=JavaScript")
      .set("Authorization", `Bearer ${createToken("user")}`);

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.events).toHaveLength(1);
    expect(response.body.events[0].name).toBe(
      "JavaScript Conference"
    );
  });

  // ==========================================
  // SEARCH EVENTS BY VENUE
  // ==========================================

  it("should search events by venue", async () => {
    await Event.create([
      {
        ...validEvent,
        eventCode: "EVT201",
        venue: "Jaipur Convention Centre",
      },
      {
        ...validEvent,
        eventCode: "EVT202",
        venue: "Delhi Stadium",
      },
    ]);

    const response = await request(app)
      .get("/api/events/search?venue=Jaipur")
      .set("Authorization", `Bearer ${createToken("user")}`);

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.events).toHaveLength(1);
    expect(response.body.events[0].venue).toBe(
      "Jaipur Convention Centre"
    );
  });

  // ==========================================
  // SEARCH EVENTS BY CATEGORY
  // ==========================================

  it("should search events by category", async () => {
    await Event.create([
      {
        ...validEvent,
        eventCode: "EVT301",
        category: "concert",
      },
      {
        ...validEvent,
        eventCode: "EVT302",
        category: "sports",
      },
    ]);

    const response = await request(app)
      .get("/api/events/search?category=concert")
      .set("Authorization", `Bearer ${createToken("user")}`);

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.events).toHaveLength(1);
    expect(response.body.events[0].category).toBe("concert");
  });

  // ==========================================
  // SEARCH EVENTS BY DATE RANGE
  // ==========================================

  it("should search events by date range", async () => {
    const targetDate = futureDate(60);
    const outsideDate = futureDate(90);

    await Event.create([
      {
        ...validEvent,
        eventCode: "EVT401",
        name: "June Conference",
        date: targetDate,
      },
      {
        ...validEvent,
        eventCode: "EVT402",
        name: "August Concert",
        date: outsideDate,
      },
    ]);

    const startDate = new Date(
      targetDate.getTime() - 24 * 60 * 60 * 1000
    )
      .toISOString()
      .slice(0, 10);

    const endDate = new Date(
      targetDate.getTime() + 24 * 60 * 60 * 1000
    )
      .toISOString()
      .slice(0, 10);

    const response = await request(app)
      .get(
        `/api/events/search?startDate=${startDate}&endDate=${endDate}`
      )
      .set("Authorization", `Bearer ${createToken("user")}`);

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.events).toHaveLength(1);
    expect(response.body.events[0].name).toBe(
      "June Conference"
    );
  });

  // ==========================================
  // SEARCH EVENTS BY PRICE RANGE
  // ==========================================

  it("should search events by ticket price range", async () => {
    await Event.create([
      {
        ...validEvent,
        eventCode: "EVT501",
        ticketPrice: 500,
      },
      {
        ...validEvent,
        eventCode: "EVT502",
        ticketPrice: 1500,
      },
      {
        ...validEvent,
        eventCode: "EVT503",
        ticketPrice: 3000,
      },
    ]);

    const response = await request(app)
      .get("/api/events/search?minPrice=400&maxPrice=2000")
      .set("Authorization", `Bearer ${createToken("user")}`);

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.events).toHaveLength(2);

    // Sort prices before comparison because database result order is not guaranteed.
    expect(
      response.body.events
        .map((event) => event.ticketPrice)
        .sort((a, b) => a - b)
    ).toEqual([500, 1500]);
  });
});
