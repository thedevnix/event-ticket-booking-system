
const { z } = require("zod");

// Common validation rules
const eventFields = {
  eventCode: z
    .string()
    .trim()
    .min(1, "Event code is required")
    .transform((value) => value.toUpperCase()),

  name: z
    .string()
    .trim()
    .min(3, "Event name must contain at least 3 characters"),

  venue: z
    .string()
    .trim()
    .min(2, "Venue must contain at least 2 characters"),

  category: z
    .string()
    .trim()
    .toLowerCase()
    .pipe(
      z.enum(
        ["concert", "conference", "sports", "theatre"],
        {
          message: "Invalid event category",
        }
      )
    ),

  date: z
    .string()
    .datetime({
      message: "Please provide a valid date",
    }),

  ticketPrice: z
    .number()
    .finite("Ticket price must be a valid number")
    .min(0, "Ticket price cannot be negative"),

  totalSeats: z
    .number()
    .int("Total seats must be a whole number")
    .min(0, "Total seats cannot be negative"),
};

// Create Event Validation
const createEventSchema = z.object(eventFields);

// Update Event Validation
const updateEventSchema = z
  .object(eventFields)
  .partial()
  .refine(
    (data) => Object.keys(data).length > 0,
    {
      message: "At least one field is required for update",
    }
  );

// Export schemas
module.exports = {
  createEventSchema,
  updateEventSchema,
};
