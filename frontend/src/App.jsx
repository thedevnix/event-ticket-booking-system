
import './App.css';
import { motion, AnimatePresence } from 'framer-motion';

import { useState, useEffect } from 'react';

import {
  BrowserRouter,
  Routes,
  Route,
  Link,
  Navigate,
  useNavigate,
} from 'react-router-dom';

import Login from './pages/Login';
import Register from './pages/Register';
import Bookings from './pages/Bookings';
import AdminDashboard from './pages/AdminDashboard';

import {
  getUpcomingEvents,
  searchEvents,
  bookTickets,
} from './services/eventService';

// ========================================
// EVENT IMAGES
// ========================================

const eventImages = {
  music:
    'https://images.unsplash.com/photo-1459749411175-04bf5292ceea?w=900',

  technology:
    'https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=900',

  sports:
    'https://images.unsplash.com/photo-1531415074968-036ba1b575da?w=900',

  default:
    'https://images.unsplash.com/photo-1501386761578-eac5c94b800a?w=900',
};

// ========================================
// GET CURRENT USER
// ========================================

const getCurrentUser = () => {
  try {
    const user = localStorage.getItem('user');
    return user ? JSON.parse(user) : null;
  } catch {
    return null;
  }
};

// ========================================
// NAVBAR
// ========================================

function Navbar() {
  const [user, setUser] = useState(getCurrentUser);

  const isLoggedIn = Boolean(localStorage.getItem('token'));

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');

    setUser(null);

    window.location.href = '/';
  };

  return (
    <nav className="navbar">
      <Link to="/" className="brand">
        <span className="brand-icon">E</span>
        Eventify
      </Link>

      <div className="nav-links">
        <a href="/#events">Explore Events</a>
        <a href="/#about">About</a>
      </div>

      <div className="nav-actions">
        {isLoggedIn ? (
          <>
            {user?.role === 'admin' ? (
              <Link to="/admin" className="login-btn">
                Admin Dashboard
              </Link>
            ) : (
              <Link to="/bookings" className="login-btn">
                My Bookings
              </Link>
            )}

            <button
              className="register-btn"
              onClick={handleLogout}
            >
              Logout
            </button>
          </>
        ) : (
          <>
            <Link to="/login" className="login-btn">
              Login
            </Link>

            <Link to="/register" className="register-btn">
              Get Started
            </Link>
          </>
        )}
      </div>
    </nav>
  );
}

// ========================================
// HOME PAGE
// ========================================

function Home() {
  const navigate = useNavigate();

  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [currentTime, setCurrentTime] = useState(0);

  const [selectedEvent, setSelectedEvent] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [bookingLoading, setBookingLoading] = useState(false);
  const [bookingError, setBookingError] = useState('');

  // Search filters
  const [filters, setFilters] = useState({
    name: '',
    venue: '',
    category: '',
    startDate: '',
    endDate: '',
    minPrice: '',
    maxPrice: '',
  });

  const [searchLoading, setSearchLoading] = useState(false);

  // ========================================
  // FETCH UPCOMING EVENTS
  // ========================================

  useEffect(() => {
    let cancelled = false;

    const fetchEvents = async () => {
      try {
        const data = await getUpcomingEvents();

        if (!cancelled) {
          console.log('Events API Response:', data);
          setEvents(data.events || []);
        }
      } catch (err) {
        console.error('Fetch Events Error:', err);

        if (!cancelled) {
          setError(
            err.response?.data?.message ||
              'Unable to load events.'
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    if (localStorage.getItem('token')) {
      const timer = window.setTimeout(() => {
        fetchEvents();
      }, 0);

      return () => {
        cancelled = true;
        window.clearTimeout(timer);
      };
    }

    return () => {
      cancelled = true;
    };
  }, []);

  // ========================================
  // UPDATE CURRENT TIME
  // ========================================

  useEffect(() => {
    const initialTimeout = window.setTimeout(() => {
      setCurrentTime(Date.now());
    }, 0);

    const interval = window.setInterval(() => {
      setCurrentTime(Date.now());
    }, 1000);

    return () => {
      window.clearTimeout(initialTimeout);
      window.clearInterval(interval);
    };
  }, []);

  // ========================================
  // SEARCH EVENTS
  // ========================================

  const handleSearch = async (event) => {
    event.preventDefault();

    try {
      setSearchLoading(true);
      setError('');

      const activeFilters = Object.fromEntries(
        Object.entries(filters).filter(
          ([, value]) => value !== ''
        )
      );

      const data = await searchEvents(activeFilters);

      setEvents(data.events || []);
    } catch (err) {
      console.error('Search Events Error:', err);

      setError(
        err.response?.data?.message ||
          'Unable to search events.'
      );
    } finally {
      setSearchLoading(false);
    }
  };

  // ========================================
  // CLEAR FILTERS
  // ========================================

  const handleClearFilters = async () => {
    const emptyFilters = {
      name: '',
      venue: '',
      category: '',
      startDate: '',
      endDate: '',
      minPrice: '',
      maxPrice: '',
    };

    setFilters(emptyFilters);

    if (!localStorage.getItem('token')) {
      setEvents([]);
      return;
    }

    try {
      setLoading(true);
      setError('');

      const data = await getUpcomingEvents();

      setEvents(data.events || []);
    } catch (err) {
      console.error('Reload Events Error:', err);

      setError(
        err.response?.data?.message ||
          'Unable to load events.'
      );
    } finally {
      setLoading(false);
    }
  };

  // ========================================
  // FORMAT EVENT DATE
  // ========================================

  const formatDate = (date) => {
    if (!date) return 'Date unavailable';

    return new Date(date)
      .toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      })
      .toUpperCase();
  };

  // ========================================
  // GET EVENT IMAGE
  // ========================================

  const getEventImage = (category) => {
    const key = category?.toLowerCase();

    if (
      key?.includes('music') ||
      key?.includes('concert')
    ) {
      return eventImages.music;
    }

    if (key?.includes('tech')) {
      return eventImages.technology;
    }

    if (
      key?.includes('sport') ||
      key?.includes('cricket')
    ) {
      return eventImages.sports;
    }

    return eventImages.default;
  };

  // ========================================
  // OPEN BOOKING MODAL
  // ========================================

  const openBookingModal = (event) => {
    if (!localStorage.getItem('token')) {
      navigate('/login');
      return;
    }

    if (getCurrentUser()?.role === 'admin') {
      alert('Admin accounts cannot book tickets.');
      return;
    }

    const eventStarted =
      currentTime > 0 &&
      new Date(event.date).getTime() <= currentTime;

    if (eventStarted) {
      alert('This event has already started.');
      return;
    }

    setSelectedEvent(event);
    setQuantity(1);
    setBookingError('');
  };

  // ========================================
  // CLOSE BOOKING MODAL
  // ========================================

  const closeBookingModal = () => {
    if (bookingLoading) return;

    setSelectedEvent(null);
    setQuantity(1);
    setBookingError('');
  };

  // ========================================
  // CONFIRM BOOKING
  // ========================================

  const handleBooking = async () => {
    if (!selectedEvent) return;

    try {
      setBookingLoading(true);
      setBookingError('');

      await bookTickets(selectedEvent._id, quantity);

      setSelectedEvent(null);
      setQuantity(1);

      navigate('/bookings');
    } catch (err) {
      console.error('Booking Error:', err);

      setBookingError(
        err.response?.data?.message ||
          'Booking failed. Please try again.'
      );
    } finally {
      setBookingLoading(false);
    }
  };

  // ========================================
  // HOME PAGE UI
  // ========================================

  return (
    <div className="app" id="top">
      <Navbar />

      <main>
        {/* HERO SECTION */}

        <motion.section
          className="hero"
          initial="hidden"
          animate="visible"
          variants={{
            hidden: { opacity: 0 },
            visible: {
              opacity: 1,
              transition: {
                staggerChildren: 0.18,
                delayChildren: 0.1,
              },
            },
          }}
        >
          <motion.div
            className="hero-content"
            variants={{
              hidden: { opacity: 0, y: 35 },
              visible: {
                opacity: 1,
                y: 0,
                transition: {
                  duration: 0.7,
                  ease: 'easeOut',
                },
              },
            }}
          >
            <motion.span
              className="eyebrow"
              variants={{
                hidden: { opacity: 0, y: 15 },
                visible: { opacity: 1, y: 0 },
              }}
            >
              YOUR NEXT EXPERIENCE STARTS HERE
            </motion.span>

            <motion.h1
              variants={{
                hidden: { opacity: 0, y: 25 },
                visible: {
                  opacity: 1,
                  y: 0,
                  transition: { duration: 0.7 },
                },
              }}
            >
              Moments worth
              <br />
              <span>remembering.</span>
            </motion.h1>

            <motion.p
              variants={{
                hidden: { opacity: 0, y: 20 },
                visible: { opacity: 1, y: 0 },
              }}
            >
              Discover amazing events, book your tickets, and
              create memories that last forever.
            </motion.p>

            <motion.a
              href="#events"
              className="explore-btn"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.96 }}
              variants={{
                hidden: { opacity: 0, y: 20 },
                visible: { opacity: 1, y: 0 },
              }}
            >
              Explore Events <span>→</span>
            </motion.a>

            <motion.div
              className="hero-stats"
              variants={{
                hidden: { opacity: 0, y: 20 },
                visible: { opacity: 1, y: 0 },
              }}
            >
              <motion.div whileHover={{ y: -5 }}>
                <strong>100+</strong>
                <span>Events</span>
              </motion.div>

              <motion.div whileHover={{ y: -5 }}>
                <strong>10K+</strong>
                <span>Happy attendees</span>
              </motion.div>

              <motion.div whileHover={{ y: -5 }}>
                <strong>50+</strong>
                <span>Venues</span>
              </motion.div>
            </motion.div>
          </motion.div>

          <motion.div
            className="hero-image"
            initial={{ opacity: 0, x: 45, scale: 0.96 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            transition={{
              duration: 0.9,
              delay: 0.35,
              ease: 'easeOut',
            }}
            whileHover={{ scale: 1.02 }}
          >
            <img
              src="https://images.unsplash.com/photo-1501386761578-eac5c94b800a?w=1200"
              alt="Live music event"
            />

            <div className="image-caption">
              <span>LIVE EXPERIENCES</span>
              <strong>Make every moment count.</strong>
            </div>
          </motion.div>
        </motion.section>

        {/* EVENTS SECTION */}

        <section className="events-section" id="events">
          <div className="section-heading">
            <div>
              <span className="eyebrow">
                FIND YOUR NEXT EXPERIENCE
              </span>

              <h2>Upcoming Events</h2>

              <p>
                Explore events and find something you'll love.
              </p>
            </div>

            <a href="#events" className="view-all">
              View all events →
            </a>
          </div>

          {/* EVENT SEARCH AND FILTERS */}

          {localStorage.getItem('token') && (
            <form
              className="event-filters"
              onSubmit={handleSearch}
            >
              <div className="filter-input">
                <label htmlFor="filter-name">
                  Event Name
                </label>

                <input
                  id="filter-name"
                  type="text"
                  placeholder="Search event name..."
                  value={filters.name}
                  onChange={(e) =>
                    setFilters({
                      ...filters,
                      name: e.target.value,
                    })
                  }
                />
              </div>

              <div className="filter-input">
                <label htmlFor="filter-venue">
                  Venue
                </label>

                <input
                  id="filter-venue"
                  type="text"
                  placeholder="Search venue..."
                  value={filters.venue}
                  onChange={(e) =>
                    setFilters({
                      ...filters,
                      venue: e.target.value,
                    })
                  }
                />
              </div>

              <div className="filter-input">
                <label htmlFor="filter-category">
                  Category
                </label>

                <select
                  id="filter-category"
                  value={filters.category}
                  onChange={(e) =>
                    setFilters({
                      ...filters,
                      category: e.target.value,
                    })
                  }
                >
                  <option value="">All Categories</option>
                  <option value="concert">Concert</option>
                  <option value="conference">
                    Conference
                  </option>
                  <option value="sports">Sports</option>
                  <option value="theatre">Theatre</option>
                </select>
              </div>

              <div className="filter-input">
                <label htmlFor="filter-start-date">
                  Start Date
                </label>

                <input
                  id="filter-start-date"
                  type="date"
                  value={filters.startDate}
                  onChange={(e) =>
                    setFilters({
                      ...filters,
                      startDate: e.target.value,
                    })
                  }
                />
              </div>

              <div className="filter-input">
                <label htmlFor="filter-end-date">
                  End Date
                </label>

                <input
                  id="filter-end-date"
                  type="date"
                  min={filters.startDate || undefined}
                  value={filters.endDate}
                  onChange={(e) =>
                    setFilters({
                      ...filters,
                      endDate: e.target.value,
                    })
                  }
                />
              </div>

              <div className="filter-input">
                <label htmlFor="filter-min-price">
                  Minimum Price (₹)
                </label>

                <input
                  id="filter-min-price"
                  type="number"
                  min="0"
                  placeholder="Min price"
                  value={filters.minPrice}
                  onChange={(e) =>
                    setFilters({
                      ...filters,
                      minPrice: e.target.value,
                    })
                  }
                />
              </div>

              <div className="filter-input">
                <label htmlFor="filter-max-price">
                  Maximum Price (₹)
                </label>

                <input
                  id="filter-max-price"
                  type="number"
                  min="0"
                  placeholder="Max price"
                  value={filters.maxPrice}
                  onChange={(e) =>
                    setFilters({
                      ...filters,
                      maxPrice: e.target.value,
                    })
                  }
                />
              </div>

              <div className="filter-actions">
                <button
                  type="submit"
                  className="search-filter-btn"
                  disabled={searchLoading || loading}
                >
                  {searchLoading
                    ? 'Searching...'
                    : 'Search Events'}
                </button>

                <button
                  type="button"
                  className="clear-filter-btn"
                  onClick={handleClearFilters}
                  disabled={loading || searchLoading}
                >
                  Clear Filters
                </button>
              </div>
            </form>
          )}

          {/* LOADING */}

          {loading && localStorage.getItem('token') && (
            <p>Loading upcoming events...</p>
          )}

          {/* ERROR */}

          {error && (
            <p className="auth-error">{error}</p>
          )}

          {/* NO EVENTS */}

          {(!loading || !localStorage.getItem('token')) &&
            !error &&
            events.length === 0 && (
              <p>
                {localStorage.getItem('token')
                  ? 'No upcoming events available right now.'
                  : 'Please login to explore upcoming events.'}
              </p>
            )}

          {/* EVENT CARDS */}

          {!loading && !error && events.length > 0 && (
            <motion.div
              className="event-grid"
              initial="hidden"
              whileInView="visible"
              viewport={{
                once: true,
                amount: 0.15,
              }}
              variants={{
                hidden: {
                  opacity: 0,
                },
                visible: {
                  opacity: 1,
                  transition: {
                    staggerChildren: 0.12,
                  },
                },
              }}
            >
              {events.map((event) => {
                const seats = event.availableSeats ?? 0;
                const soldOut = seats <= 0;

                const eventStarted =
                  currentTime > 0 &&
                  new Date(event.date).getTime() <= currentTime;

                const bookingDisabled =
                  soldOut || eventStarted;

                return (
                  <motion.article
                    className="event-card"
                    key={event._id}
                    variants={{
                      hidden: {
                        opacity: 0,
                        y: 28,
                      },
                      visible: {
                        opacity: 1,
                        y: 0,
                        transition: {
                          duration: 0.5,
                          ease: 'easeOut',
                        },
                      },
                    }}
                    whileHover={{
                      y: -8,
                      transition: {
                        duration: 0.2,
                      },
                    }}
                  >
                    <div className="event-image">
                      <motion.img
                        src={getEventImage(event.category)}
                        alt={event.name}
                        whileHover={{
                          scale: 1.08,
                        }}
                        transition={{
                          duration: 0.35,
                          ease: 'easeOut',
                        }}
                      />

                      <span className="category-tag">
                        {event.category}
                      </span>
                    </div>

                    <div className="event-details">
                      <span className="event-date">
                        {formatDate(event.date)}
                      </span>

                      <h3>{event.name}</h3>

                      <p className="event-venue">
                        📍 {event.venue}
                      </p>

                      <div className="event-footer">
                        <div>
                          <span className="price-label">
                            Starting from
                          </span>

                          <strong>
                            ₹{event.ticketPrice}
                          </strong>
                        </div>

                        <motion.button
                          className="book-btn"
                          disabled={bookingDisabled}
                          onClick={() =>
                            openBookingModal(event)
                          }
                          whileHover={
                            bookingDisabled
                              ? {}
                              : { scale: 1.04 }
                          }
                          whileTap={
                            bookingDisabled
                              ? {}
                              : { scale: 0.97 }
                          }
                        >
                          {soldOut
                            ? 'Sold Out'
                            : eventStarted
                              ? 'Event Started'
                              : 'Book Now'}
                        </motion.button>
                      </div>

                      <p className="seats-info">
                        {soldOut
                          ? 'No seats available'
                          : `${seats} seats available`}
                      </p>
                    </div>
                  </motion.article>
                );
              })}
            </motion.div>
          )}
        </section>
      </main>

      {/* ========================================
          PREMIUM FOOTER
      ======================================== */}

      <footer className="premium-footer" id="about">
        <div className="footer-container">

          <div className="footer-main">

            {/* BRAND SECTION */}

            <div className="footer-brand-section">
              <Link to="/" className="footer-brand">
                <span className="footer-brand-icon">E</span>

                <span>
                  Eventify
                  <span className="footer-brand-dot">.</span>
                </span>
              </Link>

              <p className="footer-description">
                Discover unforgettable experiences, explore exciting
                events, and create memories that last a lifetime.
              </p>

              <div className="footer-status">
                <span className="footer-status-dot"></span>
                Your next experience starts here.
              </div>
            </div>

            {/* EXPLORE LINKS */}

            <div className="footer-column">
              <h4>Explore</h4>

              <Link to="/">Home</Link>
              <a href="/#events">Upcoming Events</a>
              <a href="/#events">Discover Events</a>
            </div>

            {/* ACCOUNT LINKS */}

            <div className="footer-column">
              <h4>Your Account</h4>

              <Link to="/login">Login</Link>
              <Link to="/register">Create Account</Link>
              <Link to="/bookings">My Bookings</Link>
            </div>

            {/* INFORMATION */}

            <div className="footer-column">
              <h4>Discover More</h4>

              <a href="/#about">About Eventify</a>
              <a href="/#events">Find Events</a>
              <Link to="/">Start Exploring</Link>
            </div>

          </div>

          {/* DIVIDER */}

          <div className="footer-divider"></div>

          {/* FOOTER BOTTOM */}

          <div className="footer-bottom">

            <p>
              © {currentTime
                ? new Date(currentTime).getFullYear()
                : ''} Eventify. All rights reserved.
            </p>

            <p className="footer-made">
              Made for moments that matter <span>♥</span>
            </p>

            <a href="#top" className="footer-back-top">
              Back to top ↑
            </a>

          </div>

        </div>
      </footer>

      {/* ========================================
          APPLE-INSPIRED BOOKING MODAL
      ======================================== */}

      <AnimatePresence>
        {selectedEvent && (
          <motion.div
            className="booking-modal-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{
              duration: 0.35,
              ease: [0.22, 1, 0.36, 1],
            }}
            style={{
              backdropFilter: 'blur(0px)',
            }}
            onClick={closeBookingModal}
          >
            <motion.div
              className="booking-modal"
              initial={{
                opacity: 0,
                y: 35,
                scale: 0.94,
                filter: 'blur(8px)',
              }}
              animate={{
                opacity: 1,
                y: 0,
                scale: 1,
                filter: 'blur(0px)',
              }}
              exit={{
                opacity: 0,
                y: 18,
                scale: 0.97,
                filter: 'blur(5px)',
              }}
              transition={{
                type: 'spring',
                stiffness: 260,
                damping: 25,
                mass: 0.8,
              }}
              onClick={(e) => e.stopPropagation()}
            >
              {/* MODAL HEADER */}

              <motion.div
                className="booking-modal-header"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  delay: 0.12,
                  duration: 0.4,
                }}
              >
                <h2>Book Your Tickets</h2>

                <button
                  className="booking-close"
                  onClick={closeBookingModal}
                  disabled={bookingLoading}
                  aria-label="Close booking modal"
                >
                  ×
                </button>
              </motion.div>

              {/* MODAL CONTENT */}

              <motion.div
                initial="hidden"
                animate="visible"
                variants={{
                  hidden: {
                    opacity: 0,
                  },
                  visible: {
                    opacity: 1,
                    transition: {
                      staggerChildren: 0.09,
                      delayChildren: 0.16,
                    },
                  },
                }}
              >
                <motion.p
                  className="booking-event-name"
                  variants={{
                    hidden: {
                      opacity: 0,
                      y: 12,
                    },
                    visible: {
                      opacity: 1,
                      y: 0,
                    },
                  }}
                >
                  {selectedEvent.name}
                </motion.p>

                <motion.p
                  className="booking-event-info"
                  variants={{
                    hidden: {
                      opacity: 0,
                      y: 12,
                    },
                    visible: {
                      opacity: 1,
                      y: 0,
                    },
                  }}
                >
                  📍 {selectedEvent.venue}
                </motion.p>

                {/* TICKET QUANTITY */}

                <motion.div
                  className="ticket-quantity"
                  variants={{
                    hidden: {
                      opacity: 0,
                      y: 12,
                    },
                    visible: {
                      opacity: 1,
                      y: 0,
                    },
                  }}
                >
                  <label>Number of tickets</label>

                  <div className="quantity-controls">
                    <button
                      onClick={() =>
                        setQuantity((q) => Math.max(1, q - 1))
                      }
                      disabled={
                        quantity <= 1 || bookingLoading
                      }
                    >
                      −
                    </button>

                    <strong>{quantity}</strong>

                    <button
                      onClick={() =>
                        setQuantity((q) =>
                          Math.min(
                            selectedEvent.availableSeats,
                            q + 1
                          )
                        )
                      }
                      disabled={
                        quantity >= selectedEvent.availableSeats ||
                        bookingLoading
                      }
                    >
                      +
                    </button>
                  </div>
                </motion.div>

                {/* TOTAL PRICE */}

                <motion.div
                  className="booking-total"
                  variants={{
                    hidden: {
                      opacity: 0,
                      y: 12,
                    },
                    visible: {
                      opacity: 1,
                      y: 0,
                    },
                  }}
                >
                  <span>Total Amount</span>

                  <strong>
                    ₹{selectedEvent.ticketPrice * quantity}
                  </strong>
                </motion.div>

                {/* BOOKING ERROR */}

                <AnimatePresence>
                  {bookingError && (
                    <motion.p
                      className="booking-error"
                      initial={{
                        opacity: 0,
                        y: 8,
                        height: 0,
                      }}
                      animate={{
                        opacity: 1,
                        y: 0,
                        height: 'auto',
                      }}
                      exit={{
                        opacity: 0,
                        y: -5,
                        height: 0,
                      }}
                    >
                      {bookingError}
                    </motion.p>
                  )}
                </AnimatePresence>

                {/* CONFIRM BOOKING */}

                <motion.button
                  className="confirm-booking-btn"
                  onClick={handleBooking}
                  disabled={bookingLoading}
                  whileHover={
                    bookingLoading
                      ? {}
                      : {
                          scale: 1.02,
                          transition: {
                            duration: 0.2,
                          },
                        }
                  }
                  whileTap={
                    bookingLoading
                      ? {}
                      : { scale: 0.98 }
                  }
                >
                  {bookingLoading
                    ? 'Processing Booking...'
                    : 'Confirm Booking'}
                </motion.button>
              </motion.div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ========================================
// PROTECTED ROUTE
// ========================================

function ProtectedRoute({ children }) {
  const token = localStorage.getItem('token');

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  return children;
}

// ========================================
// ADMIN PROTECTED ROUTE
// ========================================

function AdminProtectedRoute({ children }) {
  const token = localStorage.getItem('token');
  const user = getCurrentUser();

  if (!token) {
    return <Navigate to="/login" replace />;
  }

  if (user?.role !== 'admin') {
    return <Navigate to="/" replace />;
  }

  return children;
}

// ========================================
// MAIN APP
// ========================================

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />

        <Route path="/login" element={<Login />} />

        <Route path="/register" element={<Register />} />

        <Route
          path="/bookings"
          element={
            <ProtectedRoute>
              <Bookings />
            </ProtectedRoute>
          }
        />

        <Route
          path="/admin"
          element={
            <AdminProtectedRoute>
              <AdminDashboard />
            </AdminProtectedRoute>
          }
        />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
