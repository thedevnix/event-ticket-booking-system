const mongoose = require("mongoose");

const bookingSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "User is required"],
    },

    event: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Event",
      required: [true, "Event is required"],
    },

    tickets: {
      type: Number,
      required: [true, "Ticket quantity is required"],
      min: [1, "At least one ticket must be booked"],
      validate: {
        validator: Number.isInteger,
        message: "Ticket quantity must be a whole number",
      },
    },

    // Original ticket price when booking was created
    ticketPriceAtBooking: {
      type: Number,
      required: [true, "Ticket price at booking is required"],
      min: [0, "Ticket price at booking cannot be negative"],
      validate: {
        validator: Number.isFinite,
        message: "Ticket price at booking must be a finite number",
      },
    },

    totalPrice: {
      type: Number,
      required: [true, "Total price is required"],
      min: [0, "Total price cannot be negative"],
      validate: {
        validator: Number.isFinite,
        message: "Total price must be a finite number",
      },
    },

    bookingDate: {
      type: Date,
      default: Date.now,
    },

    status: {
      type: String,
      enum: ["confirmed", "cancelled"],
      default: "confirmed",
    },
  },
  {
    timestamps: true,
  }
);

// Optimize logged-in user's booking history query.
bookingSchema.index({ user: 1, bookingDate: -1 });

const Booking =
  mongoose.models.Booking ||
  mongoose.model("Booking", bookingSchema);

module.exports = Booking;