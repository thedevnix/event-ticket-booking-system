
import {
  describe,
  it,
  expect,
} from "vitest";

const Event = require("../src/models/event.model");

describe("Event Model", () => {
  const validEvent = {
    eventCode: "EVT001",
    name: "Tech Conference 2027",
    venue: "Jaipur Convention Centre",
    category: "conference",
    date: new Date("2027-06-15T10:00:00Z"),
    ticketPrice: 999,
    totalSeats: 500,
    availableSeats: 500,
  };

  it("should create an event with valid data", async () => {
    const event = new Event(validEvent);

    await expect(event.validate()).resolves.toBeUndefined();
  });

  it("should require all mandatory fields", async () => {
    const event = new Event({});

    await expect(event.validate()).rejects.toThrow();
  });

  it("should reject an invalid event category", async () => {
    const event = new Event({
      ...validEvent,
      category: "party",
    });

    await expect(event.validate()).rejects.toThrow();
  });

  it("should reject a negative ticket price", async () => {
    const event = new Event({
      ...validEvent,
      ticketPrice: -100,
    });

    await expect(event.validate()).rejects.toThrow();
  });

  it("should reject a negative number of total seats", async () => {
    const event = new Event({
      ...validEvent,
      totalSeats: -10,
    });

    await expect(event.validate()).rejects.toThrow();
  });

  it("should reject decimal seat counts", async () => {
    const event = new Event({
      ...validEvent,
      totalSeats: 10.5,
    });

    await expect(event.validate()).rejects.toThrow();
  });

  it("should reject available seats greater than total seats", async () => {
    const event = new Event({
      ...validEvent,
      totalSeats: 100,
      availableSeats: 150,
    });

    await expect(event.validate()).rejects.toThrow();
  });

  it("should default available seats to total seats", () => {
    const event = new Event({
      ...validEvent,
      availableSeats: undefined,
    });

    expect(event.availableSeats).toBe(500);
  });
});
