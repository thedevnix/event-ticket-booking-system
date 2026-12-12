
const mongoose = require("mongoose");

const Event = require("../models/event.model");
const Booking = require("../models/booking.model");
const User = require("../models/user.model");

const {
  createEventSchema,
  updateEventSchema,
} = require("../validators/event.validator");

// Custom error for expected transaction failures
class BookingError extends Error {
  constructor(message, statusCode) {
    super(message);
    this.name = "BookingError";
    this.statusCode = statusCode;
  }
}

// Escape special regex characters in user input
const escapeRegex = (value) => {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
};

// Validate whether an event date is in the future
const isFutureDate = (date) => {
  return new Date(date).getTime() > Date.now();
};

// CREATE EVENT
const createEvent = async (req, res) => {
  try {
    const validation = createEventSchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid event data",
        errors: validation.error.issues,
      });
    }

    if (!isFutureDate(validation.data.date)) {
      return res.status(400).json({
        success: false,
        message: "Event date must be in the future",
      });
    }

    const event = await Event.create(validation.data);

    return res.status(201).json({
      success: true,
      message: "Event created successfully",
      event,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Event code already exists",
      });
    }

    console.error("Create Event Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to create event",
    });
  }
};

// GET UPCOMING EVENTS
const getUpcomingEvents = async (req, res) => {
  try {
    const events = await Event.find({
      date: { $gt: new Date() },
    }).sort({
      date: 1,
      _id: 1,
    });

    return res.status(200).json({
      success: true,
      events,
    });
  } catch (error) {
    console.error("Get Upcoming Events Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch events",
    });
  }
};

// SEARCH EVENTS
const searchEvents = async (req, res) => {
  try {
    const {
      name,
      venue,
      category,
      startDate,
      endDate,
      minPrice,
      maxPrice,
    } = req.query;

    const filters = {
      date: { $gt: new Date() },
    };

    // NAME FILTER
    if (name !== undefined) {
      if (typeof name !== "string" || !name.trim()) {
        return res.status(400).json({
          success: false,
          message: "Invalid event name search",
        });
      }

      filters.name = {
        $regex: escapeRegex(name.trim()),
        $options: "i",
      };
    }

    // VENUE FILTER
    if (venue !== undefined) {
      if (typeof venue !== "string" || !venue.trim()) {
        return res.status(400).json({
          success: false,
          message: "Invalid venue search",
        });
      }

      filters.venue = {
        $regex: escapeRegex(venue.trim()),
        $options: "i",
      };
    }

    // CATEGORY FILTER
    if (category !== undefined) {
      const allowedCategories = [
        "concert",
        "conference",
        "sports",
        "theatre",
      ];

      if (
        typeof category !== "string" ||
        !allowedCategories.includes(category.toLowerCase())
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid event category",
        });
      }

      filters.category = category.toLowerCase();
    }

    // DATE FILTERS
    if (startDate !== undefined || endDate !== undefined) {
      const parsedStartDate = startDate
        ? new Date(startDate)
        : null;

      let parsedEndDate = endDate
        ? new Date(endDate)
        : null;

      if (
        parsedStartDate &&
        Number.isNaN(parsedStartDate.getTime())
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid start date",
        });
      }

      if (
        parsedEndDate &&
        Number.isNaN(parsedEndDate.getTime())
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid end date",
        });
      }

      // Include the complete end date when YYYY-MM-DD is supplied
      if (
        endDate &&
        /^\d{4}-\d{2}-\d{2}$/.test(endDate)
      ) {
        parsedEndDate.setUTCHours(23, 59, 59, 999);
      }

      if (
        parsedStartDate &&
        parsedEndDate &&
        parsedStartDate > parsedEndDate
      ) {
        return res.status(400).json({
          success: false,
          message: "Start date cannot be after end date",
        });
      }

      if (parsedStartDate) {
        filters.date.$gte = parsedStartDate;
      }

      if (parsedEndDate) {
        filters.date.$lte = parsedEndDate;
      }
    }

    // PRICE FILTERS
    if (
      minPrice !== undefined ||
      maxPrice !== undefined
    ) {
      const minimum = Number(minPrice);
      const maximum = Number(maxPrice);

      if (
        (minPrice !== undefined &&
          (!Number.isFinite(minimum) || minimum < 0)) ||
        (maxPrice !== undefined &&
          (!Number.isFinite(maximum) || maximum < 0))
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid ticket price range",
        });
      }

      if (
        minPrice !== undefined &&
        maxPrice !== undefined &&
        minimum > maximum
      ) {
        return res.status(400).json({
          success: false,
          message: "Minimum price cannot exceed maximum price",
        });
      }

      filters.ticketPrice = {};

      if (minPrice !== undefined) {
        filters.ticketPrice.$gte = minimum;
      }

      if (maxPrice !== undefined) {
        filters.ticketPrice.$lte = maximum;
      }
    }

    const events = await Event.find(filters).sort({
      date: 1,
      _id: 1,
    });

    return res.status(200).json({
      success: true,
      events,
    });
  } catch (error) {
    console.error("Search Events Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to search events",
    });
  }
};

// BOOK TICKETS USING MONGODB TRANSACTION
const bookTickets = async (req, res) => {
  const { id: eventId } = req.params;
  const { tickets } = req.body;
  const userId = req.user?.userId;

  if (!mongoose.isValidObjectId(eventId)) {
    return res.status(400).json({
      success: false,
      message: "Invalid event ID",
    });
  }

  if (!mongoose.isValidObjectId(userId)) {
    return res.status(401).json({
      success: false,
      message: "Invalid user identity",
    });
  }

  if (!Number.isSafeInteger(tickets) || tickets < 1) {
    return res.status(400).json({
      success: false,
      message: "Ticket quantity must be a positive whole number",
    });
  }

  let session;

  try {
    session = await mongoose.startSession();

    let booking;

    await session.withTransaction(async () => {
      const user = await User.findById(userId).session(session);

      if (!user) {
        throw new BookingError("User not found", 404);
      }

      const existingEvent = await Event.findById(eventId)
        .session(session);

      if (!existingEvent) {
        throw new BookingError("Event not found", 404);
      }

      const now = new Date();

      if (existingEvent.date <= now) {
        throw new BookingError(
          "Cannot book tickets for a past event",
          400
        );
      }

      // Atomically reserve available seats
      const updatedEvent = await Event.findOneAndUpdate(
        {
          _id: eventId,
          date: { $gt: now },
          availableSeats: { $gte: tickets },
        },
        {
          $inc: {
            availableSeats: -tickets,
          },
        },
        {
          returnDocument: "after",
          session,
        }
      );

      if (!updatedEvent) {
        throw new BookingError(
          "Not enough seats available",
          400
        );
      }

      // Capture original ticket price at booking time
      const ticketPriceAtBooking = updatedEvent.ticketPrice;
      const totalPrice = ticketPriceAtBooking * tickets;

      if (
        !Number.isFinite(ticketPriceAtBooking) ||
        !Number.isFinite(totalPrice)
      ) {
        throw new BookingError(
          "Invalid ticket price",
          400
        );
      }

      // Create booking within the same transaction
      const createdBookings = await Booking.create(
        [
          {
            user: userId,
            event: eventId,
            tickets,
            ticketPriceAtBooking,
            totalPrice,
          },
        ],
        { session }
      );

      booking = createdBookings[0];
    });

    if (!booking) {
      throw new Error(
        "Booking transaction completed without a result"
      );
    }

    return res.status(201).json({
      success: true,
      message: "Tickets booked successfully",
      booking,
    });
  } catch (error) {
    if (error instanceof BookingError) {
      return res.status(error.statusCode).json({
        success: false,
        message: error.message,
      });
    }

    console.error("Book Tickets Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to book tickets",
    });
  } finally {
    if (session) {
      await session.endSession();
    }
  }
};

// UPDATE EVENT
const updateEvent = async (req, res) => {
  try {
    const eventId = req.params.id;

    if (!mongoose.isValidObjectId(eventId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid event ID",
      });
    }

    const validation = updateEventSchema.safeParse(req.body);

    if (!validation.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid event data",
        errors: validation.error.issues,
      });
    }

    const updateData = validation.data;

    if (
      updateData.date !== undefined &&
      !isFutureDate(updateData.date)
    ) {
      return res.status(400).json({
        success: false,
        message: "Event date must be in the future",
      });
    }

    const existingEvent = await Event.findById(eventId);

    if (!existingEvent) {
      return res.status(404).json({
        success: false,
        message: "Event not found",
      });
    }

    let event;

    if (updateData.totalSeats !== undefined) {
      const bookedSeats =
        existingEvent.totalSeats - existingEvent.availableSeats;

      if (updateData.totalSeats < bookedSeats) {
        return res.status(400).json({
          success: false,
          message: `Total seats cannot be less than already booked seats (${bookedSeats})`,
        });
      }

      const newAvailableSeats =
        updateData.totalSeats - bookedSeats;

      event = await Event.findOneAndUpdate(
        {
          _id: eventId,
          totalSeats: existingEvent.totalSeats,
          availableSeats: existingEvent.availableSeats,
        },
        {
          $set: {
            ...updateData,
            availableSeats: newAvailableSeats,
          },
        },
        {
          returnDocument: "after",
          runValidators: true,
        }
      );

      if (!event) {
        const eventStillExists = await Event.exists({
          _id: eventId,
        });

        if (!eventStillExists) {
          return res.status(404).json({
            success: false,
            message: "Event not found",
          });
        }

        return res.status(409).json({
          success: false,
          message: "Event seats changed during update. Please retry.",
        });
      }
    } else {
      event = await Event.findByIdAndUpdate(
        eventId,
        {
          $set: updateData,
        },
        {
          returnDocument: "after",
          runValidators: true,
        }
      );
    }

    return res.status(200).json({
      success: true,
      message: "Event updated successfully",
      event,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Event code already exists",
      });
    }

    console.error("Update Event Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update event",
    });
  }
};

// DELETE EVENT
// Keep booking history consistent: an event with any booking cannot be deleted.
const deleteEvent = async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) {
    return res.status(400).json({
      success: false,
      message: "Invalid event ID",
    });
  }

  let session;

  try {
    session = await mongoose.startSession();

    let result;

    await session.withTransaction(async () => {
      const event = await Event.findById(req.params.id).session(session);

      if (!event) {
        throw new BookingError("Event not found", 404);
      }

      const hasBooking = await Booking.exists({
        event: event._id,
      }).session(session);

      if (hasBooking) {
        throw new BookingError(
          "Cannot delete an event that has booking history",
          409
        );
      }

      await Event.deleteOne({
        _id: event._id,
      }).session(session);

      result = true;
    });

    if (!result) {
      throw new Error(
        "Event deletion transaction completed without a result"
      );
    }

    return res.status(200).json({
      success: true,
      message: "Event deleted successfully",
    });
  } catch (error) {
    if (error instanceof BookingError) {
      return res.status(error.statusCode).json({
        success: false,
        message: error.message,
      });
    }

    console.error("Delete Event Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to delete event",
    });
  } finally {
    if (session) {
      await session.endSession();
    }
  }
};

// ADD SEATS
const addSeats = async (req, res) => {
  try {
    const { id } = req.params;
    const { seats } = req.body;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid event ID",
      });
    }

    if (!Number.isSafeInteger(seats) || seats <= 0) {
      return res.status(400).json({
        success: false,
        message: "Seats must be a positive whole number",
      });
    }

    const maximumExistingValue =
      Number.MAX_SAFE_INTEGER - seats;

    const updatedEvent = await Event.findOneAndUpdate(
      {
        _id: id,
        totalSeats: { $lte: maximumExistingValue },
        availableSeats: { $lte: maximumExistingValue },
      },
      {
        $inc: {
          totalSeats: seats,
          availableSeats: seats,
        },
      },
      {
        returnDocument: "after",
      }
    );

    if (!updatedEvent) {
      const eventExists = await Event.exists({ _id: id });

      if (!eventExists) {
        return res.status(404).json({
          success: false,
          message: "Event not found",
        });
      }

      return res.status(400).json({
        success: false,
        message: "Adding these seats would exceed the supported capacity",
      });
    }

    return res.status(200).json({
      success: true,
      message: `${seats} seats added successfully`,
      event: updatedEvent,
    });
  } catch (error) {
    console.error("Add Seats Error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to add seats",
    });
  }
};

// EXPORT ALL EVENT CONTROLLERS
module.exports = {
  createEvent,
  getUpcomingEvents,
  searchEvents,
  bookTickets,
  updateEvent,
  deleteEvent,
  addSeats,
};
