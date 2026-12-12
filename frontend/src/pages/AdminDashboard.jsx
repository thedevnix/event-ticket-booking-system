
import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';

import {
  createEvent,
  getUpcomingEvents,
  updateEvent,
  deleteEvent,
  addSeats,
} from '../services/eventService';

const initialFormData = {
  eventCode: '',
  name: '',
  venue: '',
  category: 'concert',
  date: '',
  ticketPrice: '',
  totalSeats: '',
};

function toDateTimeLocal(date) {
  const value = new Date(date);
  const offset = value.getTimezoneOffset() * 60000;

  return new Date(value.getTime() - offset)
    .toISOString()
    .slice(0, 16);
}

function AdminDashboard() {
  const [formData, setFormData] = useState(initialFormData);
  const [events, setEvents] = useState([]);

  const [editingEvent, setEditingEvent] = useState(null);
  const [loading, setLoading] = useState(false);
  const [eventsLoading, setEventsLoading] = useState(true);
  const [deletingId, setDeletingId] = useState(null);
  const [addingSeatsId, setAddingSeatsId] = useState(null);

  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [eventsError, setEventsError] = useState('');

  // ========================================
  // FETCH EVENTS
  // ========================================

  const fetchEvents = useCallback(async () => {
    try {
      const response = await getUpcomingEvents();

      setEvents(response.events || []);
      setEventsError('');
    } catch (err) {
      console.error('Fetch Events Error:', err);

      setEventsError(
        err.response?.data?.message || 'Unable to load events.'
      );
    } finally {
      setEventsLoading(false);
    }
  }, []);

  // Fixed: Schedule fetch outside the synchronous effect body.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      fetchEvents();
    }, 0);

    return () => {
      window.clearTimeout(timer);
    };
  }, [fetchEvents]);

  // ========================================
  // REFRESH EVENTS
  // ========================================

  const handleRefresh = () => {
    setEventsLoading(true);
    setEventsError('');
    fetchEvents();
  };

  // ========================================
  // FORM HANDLING
  // ========================================

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const resetForm = () => {
    setFormData(initialFormData);
    setEditingEvent(null);
    setError('');
  };

  // ========================================
  // CREATE / UPDATE EVENT
  // ========================================

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError('');
    setSuccess('');

    const selectedDate = new Date(formData.date);

    if (
      Number.isNaN(selectedDate.getTime()) ||
      selectedDate <= new Date()
    ) {
      setError('Please select a valid future event date and time.');
      return;
    }

    const eventData = {
      eventCode: formData.eventCode.trim().toUpperCase(),
      name: formData.name.trim(),
      venue: formData.venue.trim(),
      category: formData.category,
      date: selectedDate.toISOString(),
      ticketPrice: Number(formData.ticketPrice),
      totalSeats: Number(formData.totalSeats),
    };

    try {
      setLoading(true);

      let response;

      if (editingEvent) {
        response = await updateEvent(editingEvent._id, eventData);
        setSuccess(response.message || 'Event updated successfully!');
      } else {
        response = await createEvent(eventData);
        setSuccess(response.message || 'Event created successfully!');
      }

      resetForm();
      await fetchEvents();
    } catch (err) {
      console.error('Save Event Error:', err);

      const validationErrors = err.response?.data?.errors
        ?.map((issue) => issue.message)
        .join(', ');

      setError(
        validationErrors ||
        err.response?.data?.message ||
        'Unable to save event. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  // ========================================
  // START EDITING
  // ========================================

  const handleEdit = (event) => {
    setEditingEvent(event);

    setFormData({
      eventCode: event.eventCode,
      name: event.name,
      venue: event.venue,
      category: event.category,
      date: toDateTimeLocal(event.date),
      ticketPrice: String(event.ticketPrice),
      totalSeats: String(event.totalSeats),
    });

    setError('');
    setSuccess('');

    window.scrollTo({
      top: 0,
      behavior: 'smooth',
    });
  };

  // ========================================
  // DELETE EVENT
  // ========================================

  const handleDelete = async (eventId, eventName) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${eventName}"?`
    );

    if (!confirmed) return;

    try {
      setDeletingId(eventId);
      setEventsError('');
      setSuccess('');

      const response = await deleteEvent(eventId);

      setSuccess(response.message || 'Event deleted successfully!');
      await fetchEvents();
    } catch (err) {
      console.error('Delete Event Error:', err);

      setEventsError(
        err.response?.data?.message || 'Unable to delete event.'
      );
    } finally {
      setDeletingId(null);
    }
  };

  // ========================================
  // ADD SEATS
  // ========================================

  const handleAddSeats = async (event) => {
    const input = window.prompt(
      `How many seats do you want to add to "${event.name}"?`
    );

    if (input === null) return;

    const seats = Number(input);

    if (!Number.isSafeInteger(seats) || seats <= 0) {
      setEventsError('Please enter a positive whole number of seats.');
      return;
    }

    try {
      setAddingSeatsId(event._id);
      setEventsError('');
      setSuccess('');

      const response = await addSeats(event._id, seats);

      setSuccess(response.message || 'Seats added successfully!');
      await fetchEvents();
    } catch (err) {
      console.error('Add Seats Error:', err);

      setEventsError(
        err.response?.data?.message || 'Unable to add seats.'
      );
    } finally {
      setAddingSeatsId(null);
    }
  };

  // ========================================
  // FORMAT DATE
  // ========================================

  const formatDate = (date) => {
    return new Date(date).toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  // ========================================
  // DASHBOARD UI
  // ========================================

  return (
    <div className="admin-page">
      <header className="admin-header">
        <Link to="/" className="admin-brand">
          <span className="admin-brand-icon">T</span>
          <span>Eventify</span>
        </Link>

        <Link to="/" className="admin-back-link">
          ← Back to website
        </Link>
      </header>

      <main className="admin-main">
        <div className="admin-heading">
          <span className="admin-eyebrow">
            EVENTIFY ADMINISTRATION
          </span>

          <h1>Admin Dashboard</h1>

          <p>
            Manage your events and create memorable experiences.
          </p>
        </div>

        {/* CREATE / EDIT FORM */}

        <section className="admin-card">
          <div className="admin-card-heading">
            <div>
              <span className="admin-section-label">
                EVENT MANAGEMENT
              </span>

              <h2>
                {editingEvent ? 'Edit Event' : 'Create New Event'}
              </h2>

              <p>
                {editingEvent
                  ? 'Update the selected event details.'
                  : 'Enter the details below to publish a new event.'}
              </p>
            </div>

            <div className="admin-card-icon">
              {editingEvent ? '✎' : '+'}
            </div>
          </div>

          {error && (
            <div className="admin-alert admin-alert-error">
              {error}
            </div>
          )}

          {success && (
            <div className="admin-alert admin-alert-success">
              {success}
            </div>
          )}

          <form className="admin-form" onSubmit={handleSubmit}>
            <div className="admin-form-grid">
              <div className="admin-field">
                <label htmlFor="eventCode">Event Code</label>
                <input
                  id="eventCode"
                  type="text"
                  name="eventCode"
                  value={formData.eventCode}
                  onChange={handleChange}
                  placeholder="e.g. MUSIC-2027"
                  required
                />
              </div>

              <div className="admin-field">
                <label htmlFor="name">Event Name</label>
                <input
                  id="name"
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  placeholder="Enter event name"
                  minLength={3}
                  required
                />
              </div>

              <div className="admin-field">
                <label htmlFor="venue">Venue</label>
                <input
                  id="venue"
                  type="text"
                  name="venue"
                  value={formData.venue}
                  onChange={handleChange}
                  placeholder="Enter venue"
                  minLength={2}
                  required
                />
              </div>

              <div className="admin-field">
                <label htmlFor="category">Category</label>
                <select
                  id="category"
                  name="category"
                  value={formData.category}
                  onChange={handleChange}
                  required
                >
                  <option value="concert">Concert</option>
                  <option value="conference">Conference</option>
                  <option value="sports">Sports</option>
                  <option value="theatre">Theatre</option>
                </select>
              </div>

              <div className="admin-field admin-field-full">
                <label htmlFor="date">Event Date and Time</label>
                <input
                  id="date"
                  type="datetime-local"
                  name="date"
                  value={formData.date}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="admin-field">
                <label htmlFor="ticketPrice">Ticket Price (₹)</label>
                <input
                  id="ticketPrice"
                  type="number"
                  name="ticketPrice"
                  value={formData.ticketPrice}
                  onChange={handleChange}
                  placeholder="e.g. 999"
                  min="0"
                  step="0.01"
                  required
                />
              </div>

              <div className="admin-field">
                <label htmlFor="totalSeats">Total Seats</label>
                <input
                  id="totalSeats"
                  type="number"
                  name="totalSeats"
                  value={formData.totalSeats}
                  onChange={handleChange}
                  placeholder="e.g. 500"
                  min="0"
                  step="1"
                  required
                />
              </div>
            </div>

            <div className="admin-form-footer">
              <p>All fields are required.</p>

              <div className="admin-form-actions">
                {editingEvent && (
                  <button
                    type="button"
                    className="admin-cancel-btn"
                    onClick={resetForm}
                    disabled={loading}
                  >
                    Cancel
                  </button>
                )}

                <button
                  type="submit"
                  className="admin-submit-btn"
                  disabled={loading}
                >
                  {loading
                    ? 'Saving...'
                    : editingEvent
                      ? 'Update Event'
                      : 'Create Event'}

                  {!loading && <span>→</span>}
                </button>
              </div>
            </div>
          </form>
        </section>

        {/* EVENTS TABLE */}

        <section className="admin-card admin-events-card">
          <div className="admin-card-heading">
            <div>
              <span className="admin-section-label">
                YOUR EVENTS
              </span>

              <h2>Upcoming Events</h2>

              <p>View and manage your published events.</p>
            </div>

            <button
              type="button"
              className="admin-refresh-btn"
              onClick={handleRefresh}
              disabled={eventsLoading}
            >
              {eventsLoading ? 'Loading...' : '↻ Refresh'}
            </button>
          </div>

          {eventsError && (
            <div className="admin-alert admin-alert-error">
              {eventsError}
            </div>
          )}

          {eventsLoading ? (
            <p className="admin-empty">Loading events...</p>
          ) : events.length === 0 ? (
            <div className="admin-empty">
              <h3>No upcoming events found</h3>
              <p>Create your first event using the form above.</p>
            </div>
          ) : (
            <div className="admin-table-wrapper">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Event</th>
                    <th>Category</th>
                    <th>Date</th>
                    <th>Price</th>
                    <th>Total Seats</th>
                    <th>Available</th>
                    <th>Actions</th>
                  </tr>
                </thead>

                <tbody>
                  {events.map((event) => (
                    <tr key={event._id}>
                      <td>
                        <div className="admin-event-name">
                          <strong>{event.name}</strong>
                          <span>{event.eventCode}</span>
                          <small>{event.venue}</small>
                        </div>
                      </td>

                      <td>
                        <span className="admin-category">
                          {event.category}
                        </span>
                      </td>

                      <td>{formatDate(event.date)}</td>

                      <td>₹{event.ticketPrice}</td>

                      <td>{event.totalSeats}</td>

                      <td>
                        <span className="admin-seats">
                          {event.availableSeats}
                        </span>
                      </td>

                      <td>
                        <div className="admin-action-buttons">
                          <button
                            type="button"
                            className="admin-edit-btn"
                            onClick={() => handleEdit(event)}
                          >
                            Edit
                          </button>

                          <button
                            type="button"
                            className="admin-add-seats-btn"
                            onClick={() => handleAddSeats(event)}
                            disabled={addingSeatsId === event._id}
                          >
                            {addingSeatsId === event._id
                              ? 'Adding...'
                              : 'Add Seats'}
                          </button>

                          <button
                            type="button"
                            className="admin-delete-btn"
                            onClick={() =>
                              handleDelete(event._id, event.name)
                            }
                            disabled={deletingId === event._id}
                          >
                            {deletingId === event._id
                              ? 'Deleting...'
                              : 'Delete'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <p className="admin-footer-note">
          Eventify Admin Panel · Manage your events with ease.
        </p>
      </main>
    </div>
  );
}

export default AdminDashboard;
