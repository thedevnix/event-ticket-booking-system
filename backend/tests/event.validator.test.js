
import {
  describe,
  it,
  expect,
} from "vitest";

const {
  createEventSchema,
  updateEventSchema,
} = require("../src/validators/event.validator");

describe("Event Validation", () => {
  const validEvent = {
    eventCode: "EVT001",
    name: "Tech Conference 2027",
    venue: "Jaipur Convention Centre",
    category: "conference",
    date: "2027-06-15T10:00:00.000Z",
    ticketPrice: 999,
    totalSeats: 500,
  };

  describe("Create Event Validation", () => {
    it("should accept valid event data", () => {
      const result = createEventSchema.safeParse(validEvent);

      expect(result.success).toBe(true);
    });

    it("should reject missing required fields", () => {
      const result = createEventSchema.safeParse({
        name: "Tech Conference",
      });

      expect(result.success).toBe(false);
    });

    it("should reject an invalid event category", () => {
      const result = createEventSchema.safeParse({
        ...validEvent,
        category: "party",
      });

      expect(result.success).toBe(false);
    });

    it("should reject an invalid date", () => {
      const result = createEventSchema.safeParse({
        ...validEvent,
        date: "not-a-date",
      });

      expect(result.success).toBe(false);
    });

    it("should reject a negative ticket price", () => {
      const result = createEventSchema.safeParse({
        ...validEvent,
        ticketPrice: -100,
      });

      expect(result.success).toBe(false);
    });

    it("should reject negative total seats", () => {
      const result = createEventSchema.safeParse({
        ...validEvent,
        totalSeats: -10,
      });

      expect(result.success).toBe(false);
    });

    it("should reject decimal total seats", () => {
      const result = createEventSchema.safeParse({
        ...validEvent,
        totalSeats: 10.5,
      });

      expect(result.success).toBe(false);
    });
  });

  describe("Update Event Validation", () => {
    it("should accept partial event data", () => {
      const result = updateEventSchema.safeParse({
        name: "Updated Conference",
      });

      expect(result.success).toBe(true);
    });

    it("should reject an empty update object", () => {
      const result = updateEventSchema.safeParse({});

      expect(result.success).toBe(false);
    });

    it("should reject invalid data during update", () => {
      const result = updateEventSchema.safeParse({
        ticketPrice: -500,
      });

      expect(result.success).toBe(false);
    });
  });
});
