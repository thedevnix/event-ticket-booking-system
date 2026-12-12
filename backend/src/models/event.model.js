
const mongoose = require("mongoose");

const eventSchema = new mongoose.Schema(
  {
    eventCode: {
      type: String,
      required: [true, "Event code is required"],
      unique: true,
      trim: true,
      uppercase: true,
    },

    name: {
      type: String,
      required: [true, "Event name is required"],
      trim: true,
    },

    venue: {
      type: String,
      required: [true, "Event venue is required"],
      trim: true,
    },

    category: {
      type: String,
      required: [true, "Event category is required"],
      enum: ["concert", "conference", "sports", "theatre"],
      lowercase: true,
      trim: true,
    },

    date: {
      type: Date,
      required: [true, "Event date is required"],
    },

    ticketPrice: {
      type: Number,
      required: [true, "Ticket price is required"],
      min: [0, "Ticket price cannot be negative"],
    },

    totalSeats: {
      type: Number,
      required: [true, "Total seats are required"],
      min: [0, "Total seats cannot be negative"],
      validate: {
        validator: Number.isInteger,
        message: "Total seats must be a whole number",
      },
    },

    availableSeats: {
      type: Number,
      default: function () {
        return this.totalSeats;
      },
      min: [0, "Available seats cannot be negative"],
      validate: {
        validator: Number.isInteger,
        message: "Available seats must be a whole number",
      },
    },
  },
  {
    timestamps: true,
  }
);

// Validate seat consistency before saving a document
eventSchema.pre("validate", function () {
  if (
    this.availableSeats !== undefined &&
    this.totalSeats !== undefined &&
    this.availableSeats > this.totalSeats
  ) {
    this.invalidate(
      "availableSeats",
      "Available seats cannot exceed total seats"
    );
  }
});

const Event =
  mongoose.models.Event || mongoose.model("Event", eventSchema);

module.exports = Event;
