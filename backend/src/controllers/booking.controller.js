const mongoose = require("mongoose");

const Booking = require("../models/booking.model");
const Event = require("../models/event.model");

// Custom error for expected transaction failures
class BookingError extends Error {
  constructor(message, statusCode) {
    super(message);
    this.statusCode = statusCode;
  }
}

// Get bookings of logged-in user
const getMyBookings = async (req, res) => {
  try {
    const bookings = await Booking.find({
      user: req.user.userId,
    })
      .populate(
        "event",
        "eventCode name venue category date"
      )
      .sort({ bookingDate: -1, _id: -1 });

    return res.status(200).json({
      success: true,
      bookings,
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Failed to fetch bookings",
    });
  }
};

// Cancel a booking using MongoDB transaction
const cancelBooking = async (req, res) => {
  const { id } = req.params;
  const userId = req.user.userId;

  // Validate booking ID
  if (!mongoose.isValidObjectId(id)) {
    return res.status(400).json({
      success: false,
      message: "Invalid booking ID",
    });
  }

  let session;

  try {
    session = await mongoose.startSession();

    let result;

    await session.withTransaction(async () => {
      // Find booking inside transaction
      const booking = await Booking.findById(id).session(session);

      if (!booking) {
        result = {
          statusCode: 404,
          message: "Booking not found",
        };
        return;
      }

      // Check booking ownership
      if (booking.user.toString() !== userId.toString()) {
        result = {
          statusCode: 403,
          message: "You are not allowed to cancel this booking",
        };
        return;
      }

      // Check booking status
      if (booking.status === "cancelled") {
        result = {
          statusCode: 400,
          message: "Booking is already cancelled",
        };
        return;
      }

      // Find associated event
      const event = await Event.findById(booking.event).session(session);

      if (!event) {
        result = {
          statusCode: 404,
          message: "Associated event not found",
        };
        return;
      }

      // Cancellation is not allowed after event starts
      const now = new Date();

      if (new Date(event.date) <= now) {
        result = {
          statusCode: 400,
          message: "Cannot cancel booking after event has started",
        };
        return;
      }

      // Atomically mark booking as cancelled
      const cancelledBooking = await Booking.findOneAndUpdate(
        {
          _id: id,
          user: userId,
          status: "confirmed",
        },
        {
          $set: {
            status: "cancelled",
          },
        },
        {
          returnDocument: "after",
          session,
          runValidators: true,
        }
      );

      if (!cancelledBooking) {
        throw new BookingError(
          "Booking could not be cancelled. Please retry.",
          409
        );
      }

      // Restore available seats inside the same transaction
      const updatedEvent = await Event.findOneAndUpdate(
        {
          _id: booking.event,
          date: { $gt: now },
          $expr: {
            $lte: [
              { $add: ["$availableSeats", booking.tickets] },
              "$totalSeats",
            ],
          },
        },
        {
          $inc: {
            availableSeats: booking.tickets,
          },
        },
        {
          returnDocument: "after",
          session,
        }
      );

      if (!updatedEvent) {
        throw new BookingError(
          "Could not restore event seats. Cancellation rolled back.",
          409
        );
      }

      result = {
        statusCode: 200,
        success: true,
        message: "Booking cancelled successfully",
        booking: cancelledBooking,
      };
    });

    if (!result) {
      throw new Error(
        "Cancellation transaction completed without a result"
      );
    }

    if (result.statusCode !== 200) {
      return res.status(result.statusCode).json({
        success: false,
        message: result.message,
      });
    }

    return res.status(200).json(result);
  } catch (error) {
    if (error.statusCode) {
      return res.status(error.statusCode).json({
        success: false,
        message: error.message,
      });
    }

    return res.status(500).json({
      success: false,
      message: "Failed to cancel booking",
    });
  } finally {
    if (session) {
      await session.endSession();
    }
  }
};

module.exports = {
  getMyBookings,
  cancelBooking,
};