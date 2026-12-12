
import { describe, it, expect } from "vitest";
const mongoose = require("mongoose");

const Booking = require("../src/models/booking.model");

describe("Booking Model", () => {
  const validBooking = {
    user: new mongoose.Types.ObjectId(),
    event: new mongoose.Types.ObjectId(),
    tickets: 2,
    ticketPriceAtBooking: 1000,
    totalPrice: 2000,
  };

  it("should create a valid booking", async () => {
    const booking = new Booking(validBooking);

    await expect(booking.validate()).resolves.toBeUndefined();
  });

  it("should set booking status to confirmed by default", () => {
    const booking = new Booking(validBooking);

    expect(booking.status).toBe("confirmed");
  });

  it("should set booking date automatically", () => {
    const booking = new Booking(validBooking);

    expect(booking.bookingDate).toBeInstanceOf(Date);
  });

  it("should reject booking without a user", async () => {
    const booking = new Booking({
      ...validBooking,
      user: undefined,
    });

    await expect(booking.validate()).rejects.toThrow();
  });

  it("should reject booking without an event", async () => {
    const booking = new Booking({
      ...validBooking,
      event: undefined,
    });

    await expect(booking.validate()).rejects.toThrow();
  });

  it("should reject zero tickets", async () => {
    const booking = new Booking({
      ...validBooking,
      tickets: 0,
    });

    await expect(booking.validate()).rejects.toThrow();
  });

  it("should reject negative tickets", async () => {
    const booking = new Booking({
      ...validBooking,
      tickets: -1,
    });

    await expect(booking.validate()).rejects.toThrow();
  });

  it("should reject decimal ticket quantity", async () => {
    const booking = new Booking({
      ...validBooking,
      tickets: 1.5,
    });

    await expect(booking.validate()).rejects.toThrow();
  });

  it("should reject negative total price", async () => {
    const booking = new Booking({
      ...validBooking,
      totalPrice: -100,
    });

    await expect(booking.validate()).rejects.toThrow();
  });

  it("should reject an invalid booking status", async () => {
    const booking = new Booking({
      ...validBooking,
      status: "pending",
    });

    await expect(booking.validate()).rejects.toThrow();
  });
});
