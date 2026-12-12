
import api from './api';

// ========================================
// GET UPCOMING EVENTS
// ========================================

export const getUpcomingEvents = async () => {
  const response = await api.get('/events');
  return response.data;
};

// ========================================
// SEARCH EVENTS
// ========================================

export const searchEvents = async (filters = {}) => {
  const response = await api.get('/events/search', {
    params: filters,
  });

  return response.data;
};

// ========================================
// BOOK TICKETS
// ========================================

export const bookTickets = async (eventId, tickets) => {
  const response = await api.post(
    `/events/${eventId}/book`,
    { tickets }
  );

  return response.data;
};

// ========================================
// CREATE EVENT (ADMIN)
// ========================================

export const createEvent = async (eventData) => {
  const response = await api.post('/events', eventData);
  return response.data;
};

// ========================================
// UPDATE EVENT (ADMIN)
// ========================================

export const updateEvent = async (eventId, eventData) => {
  const response = await api.put(
    `/events/${eventId}`,
    eventData
  );

  return response.data;
};

// ========================================
// DELETE EVENT (ADMIN)
// ========================================

export const deleteEvent = async (eventId) => {
  const response = await api.delete(`/events/${eventId}`);
  return response.data;
};

// ========================================
// ADD SEATS (ADMIN)
// ========================================

export const addSeats = async (eventId, seats) => {
  const response = await api.post(
    `/events/${eventId}/add-seats`,
    { seats }
  );

  return response.data;
};
