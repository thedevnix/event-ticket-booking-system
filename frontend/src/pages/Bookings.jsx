
import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  getMyBookings,
  cancelBooking,
} from '../services/bookingService';

function Bookings() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [cancellingId, setCancellingId] = useState(null);

  // ========================================
  // FETCH BOOKINGS
  // ========================================

  const fetchBookings = useCallback(async () => {
    try {
      setLoading(true);
      setError('');

      const data = await getMyBookings();

      if (Array.isArray(data.bookings)) {
        setBookings(data.bookings);
      } else {
        setBookings([]);
      }
    } catch (err) {
      console.error('Fetch Bookings Error:', err);

      setError(
        err.response?.data?.message ||
        'Unable to load your bookings. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  // ========================================
  // INITIAL FETCH
  // ========================================

  useEffect(() => {
    const timer = window.setTimeout(() => {
      fetchBookings();
    }, 0);

    return () => {
      window.clearTimeout(timer);
    };
  }, [fetchBookings]);

  // ========================================
  // CANCEL BOOKING
  // ========================================

  const handleCancel = async (bookingId) => {
    const confirmed = window.confirm(
      'Are you sure you want to cancel this booking?'
    );

    if (!confirmed) return;

    try {
      setCancellingId(bookingId);
      setError('');
      setMessage('');

      await cancelBooking(bookingId);

      setMessage('Booking cancelled successfully!');
      await fetchBookings();
    } catch (err) {
      console.error('Cancel Booking Error:', err);

      setError(
        err.response?.data?.message ||
        'Unable to cancel booking. Please try again.'
      );
    } finally {
      setCancellingId(null);
    }
  };

  // ========================================
  // FORMAT DATE
  // ========================================

  const formatDate = (date) => {
    if (!date) return 'N/A';

    return new Date(date).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  };

  // ========================================
  // BOOKING SUMMARY
  // ========================================

  const confirmedCount = bookings.filter(
    (booking) => booking.status !== 'cancelled'
  ).length;

  const cancelledCount = bookings.filter(
    (booking) => booking.status === 'cancelled'
  ).length;

  // ========================================
  // LOADING STATE
  // ========================================

  if (loading) {
    return (
      <main className="bookings-page">
        <div className="bookings-container">
          <div className="bookings-loading">
            <div className="loading-spinner"></div>
            <h2>Loading your bookings</h2>
            <p>Please wait while we fetch your tickets.</p>
          </div>
        </div>
      </main>
    );
  }

  // ========================================
  // BOOKINGS UI
  // ========================================

  return (
    <main className="bookings-page">
      <div className="bookings-container">

        <header className="bookings-header">
          <div>
            <span className="eyebrow">
              YOUR EVENT COLLECTION
            </span>

            <h1>My Bookings</h1>

            <p>
              Your tickets, your experiences, all in one place.
            </p>
          </div>

          <Link to="/" className="explore-more-btn">
            Explore Events <span>→</span>
          </Link>
        </header>

        {error && (
          <div className="booking-alert booking-alert-error">
            <span>!</span>
            {error}
          </div>
        )}

        {message && (
          <div className="booking-alert booking-alert-success">
            <span>✓</span>
            {message}
          </div>
        )}

        <section className="booking-summary">
          <article className="summary-card">
            <span>Total Bookings</span>
            <strong>{bookings.length}</strong>
            <small>All your reservations</small>
          </article>

          <article className="summary-card">
            <span>Confirmed</span>
            <strong>{confirmedCount}</strong>
            <small>Active reservations</small>
          </article>

          <article className="summary-card">
            <span>Cancelled</span>
            <strong>{cancelledCount}</strong>
            <small>Cancelled reservations</small>
          </article>
        </section>

        <section className="bookings-section">
          <div className="bookings-section-heading">
            <div>
              <span className="section-kicker">
                BOOKING HISTORY
              </span>

              <h2>Your Tickets</h2>

              <p>
                Manage and review your event reservations.
              </p>
            </div>

            <span className="booking-count">
              {bookings.length}{' '}
              {bookings.length === 1 ? 'booking' : 'bookings'}
            </span>
          </div>

          {bookings.length === 0 ? (
            <div className="empty-bookings">
              <div className="empty-bookings-icon">🎟️</div>

              <h2>No bookings yet</h2>

              <p>
                You haven't booked any events yet.
                Discover something exciting and reserve your first ticket.
              </p>

              <Link to="/" className="explore-more-btn">
                Discover Events →
              </Link>
            </div>
          ) : (
            <div className="bookings-list">
              {bookings.map((booking) => {
                const cancelled = booking.status === 'cancelled';

                return (
                  <article
                    className="booking-card"
                    key={booking._id}
                  >
                    <div className="booking-card-top">
                      <div className="booking-card-event-info">
                        <span className="booking-event-label">
                          EVENT TICKET
                        </span>

                        <h3>
                          {booking.event?.name || 'Event'}
                        </h3>

                        <p>
                          <span>📍</span>
                          {booking.event?.venue || 'Venue unavailable'}
                        </p>
                      </div>

                      <span
                        className={`booking-status ${
                          cancelled
                            ? 'status-cancelled'
                            : 'status-confirmed'
                        }`}
                      >
                        <span className="status-dot"></span>
                        {cancelled ? 'Cancelled' : 'Confirmed'}
                      </span>
                    </div>

                    <div className="booking-divider"></div>

                    <div className="booking-details-grid">
                      <div className="booking-detail">
                        <span>Tickets</span>
                        <strong>{booking.tickets}</strong>
                      </div>

                      <div className="booking-detail">
                        <span>Price per ticket</span>
                        <strong>
                          ₹{Number(
                            booking.ticketPriceAtBooking
                          ).toLocaleString('en-IN')}
                        </strong>
                      </div>

                      <div className="booking-detail">
                        <span>Booking Date</span>
                        <strong>
                          {formatDate(booking.bookingDate)}
                        </strong>
                      </div>

                      <div className="booking-detail">
                        <span>Total Amount</span>
                        <strong className="booking-total-price">
                          ₹{Number(
                            booking.totalPrice
                          ).toLocaleString('en-IN')}
                        </strong>
                      </div>
                    </div>

                    <div className="booking-card-footer">
                      <div className="booking-reference">
                        <span>BOOKING REFERENCE</span>
                        <strong>{booking._id}</strong>
                      </div>

                      {!cancelled && (
                        <button
                          type="button"
                          className="cancel-booking-btn"
                          disabled={cancellingId === booking._id}
                          onClick={() => handleCancel(booking._id)}
                        >
                          {cancellingId === booking._id
                            ? 'Cancelling...'
                            : 'Cancel Booking'}
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}

export default Bookings;
