
const express = require("express");

const {
  createEvent,
  getUpcomingEvents,
  searchEvents,
  bookTickets,
  updateEvent,
  deleteEvent,
  addSeats,
} = require("../controllers/event.controller");

const authenticateToken = require("../middleware/auth.middleware");
const authorizeAdmin = require("../middleware/admin.middleware");

const router = express.Router();

// Admin only: Create event
router.post(
  "/",
  authenticateToken,
  authorizeAdmin,
  createEvent
);

// Authenticated users: Search events
router.get(
  "/search",
  authenticateToken,
  searchEvents
);

// Authenticated users: View upcoming events
router.get(
  "/",
  authenticateToken,
  getUpcomingEvents
);

// Admin only: Add seats to an event
router.post(
  "/:id/add-seats",
  authenticateToken,
  authorizeAdmin,
  addSeats
);

// Authenticated users: Book tickets
router.post(
  "/:id/book",
  authenticateToken,
  bookTickets
);

// Admin only: Update event
router.put(
  "/:id",
  authenticateToken,
  authorizeAdmin,
  updateEvent
);

// Admin only: Delete event
router.delete(
  "/:id",
  authenticateToken,
  authorizeAdmin,
  deleteEvent
);

module.exports = router;
