# Event Ticket Booking System

A full-stack Event Ticket Booking System developed as part of the Incubyte Software Engineering Assessment.

The application allows users to discover events, book tickets, manage their bookings, and cancel reservations. Administrators can manage events, monitor bookings, and manage seat availability.

## Live Demo

- **Frontend:** https://eventify-nine-psi.vercel.app/
- **Backend:** https://eventify-backend-scte.onrender.com/
- **GitHub Repository:** https://github.com/thedevnix/event-ticket-booking-system

## Screenshots

### Homepage
![Eventify Homepage](screenshots/homepage.webp)

### Events Listing
![Events Listing](screenshots/events.webp)

### Login
![Login Page](screenshots/login.webp)

### Ticket Booking
![Booking Screen](screenshots/booking.webp)

### My Bookings
![My Bookings](screenshots/my-bookings.webp)

### Admin Dashboard
![Admin Dashboard](screenshots/admin-dashboard.webp)

## Technology Stack

### Backend
- Node.js
- Express.js
- MongoDB
- Mongoose
- JSON Web Token (JWT)
- bcryptjs
- Zod
- Vitest
- Supertest

### Frontend
- React 19
- Vite
- JavaScript
- Tailwind CSS
- Axios
- React Router DOM
- Framer Motion

## Features

### 1. Authentication and Authorization
- User registration and login.
- Secure password hashing using bcryptjs.
- JWT-based authentication.
- Role-based access control.
- Protected API endpoints.
- Separate admin and user permissions.

### 2. Event Management

Administrators can:
- Create events.
- Update event details.
- Delete events.
- Add additional seats to existing events.

Authenticated users can:
- View upcoming events.
- Search events.
- Filter events by supported criteria.

Event information includes event name, venue, category, date and time, ticket price, total seats, and available seats.

### 3. Ticket Booking
- Authenticated users can book event tickets.
- Validates ticket quantity.
- Prevents booking when insufficient seats are available.
- Prevents booking for past events.
- Updates available seats after successful booking.
- Stores booking details and ticket price at booking time.
- Uses atomic seat updates to reduce the risk of overselling.

### 4. Booking Management
- View personal booking history.
- Cancel confirmed bookings.
- Only the booking owner can cancel their booking.
- Cancellation is allowed only before the event starts.
- Restores available seats after successful cancellation.
- Prevents duplicate cancellation.

## Project Structure

```text
event-ticket-booking/
│
├── backend/
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── middleware/
│   │   ├── models/
│   │   ├── routes/
│   │   ├── validators/
│   │   ├── app.js
│   │   └── server.js
│   ├── scripts/
│   ├── tests/
│   ├── package.json
│   └── .env.example
│
├── frontend/
│   ├── public/
│   ├── src/
│   ├── package.json
│   └── index.html
│
├── prompts/
│   └── eventify_chats.json
│
├── screenshots/
│   ├── homepage.webp
│   ├── events.webp
│   ├── login.webp
│   ├── booking.webp
│   ├── my-bookings.webp
│   └── admin-dashboard.webp
│
├── .gitignore
└── README.md
```

## Getting Started

### Prerequisites

Install the following:

- Node.js
- npm
- MongoDB (local installation or MongoDB Atlas)
- Git

### 1. Clone the Repository

```bash
git clone https://github.com/thedevnix/event-ticket-booking-system.git
cd event-ticket-booking-system
```

### 2. Install Backend Dependencies

```bash
cd backend
npm install
```

### 3. Configure Backend Environment Variables

Create a `.env` file inside the `backend` directory.

```env
PORT=8000
MONGO_URI=mongodb://127.0.0.1:27017/event_ticket_booking
JWT_SECRET=your_secure_secret_key
JWT_EXPIRES_IN=1d
```

Replace the example values with your own configuration.

For MongoDB Atlas, use your Atlas connection string as `MONGO_URI`.

### 4. Start the Backend

From the backend directory:

```bash
npm run dev
```

The backend server runs at:

```text
http://localhost:8000
```

Health-check endpoint:

```text
GET http://localhost:8000/
```

### 5. Configure and Start the Frontend

Open another terminal:

```bash
cd frontend
npm install
```

Create a `.env` file inside the frontend directory:

```env
VITE_API_URL=http://localhost:8000/api
```

Start the frontend:

```bash
npm run dev
```

Vite will display the local frontend URL in the terminal.

## API Documentation

Base URL:

```text
http://localhost:8000/api
```

All protected routes require a valid JWT access token.

### Authentication APIs

| Method | Endpoint | Description |
|---|---|---|
| POST | `/auth/register` | Register a new user |
| POST | `/auth/login` | Authenticate an existing user |

### Event APIs

| Method | Endpoint | Access |
|---|---|---|
| POST | `/events` | Admin |
| GET | `/events` | Authenticated user |
| GET | `/events/search` | Authenticated user |
| PUT | `/events/:id` | Admin |
| DELETE | `/events/:id` | Admin |
| POST | `/events/:id/book` | Authenticated user |
| POST | `/events/:id/add-seats` | Admin |

### Booking APIs

| Method | Endpoint | Description |
|---|---|---|
| GET | `/bookings/me` | Retrieve personal booking history |
| POST | `/bookings/:id/cancel` | Cancel a booking |

### Authentication Header

Include the JWT token in the request header for protected endpoints:

```http
Authorization: Bearer <your_jwt_token>
```

### Event Search

The event search endpoint supports the implemented search and filtering criteria:

- Event name
- Venue
- Category
- Date range
- Ticket price range

Example:

```http
GET /api/events/search?category=concert
```

## Testing

The backend uses Vitest and Supertest for automated testing.

Run tests from the backend directory:

```bash
cd backend
npm test
```

### Latest Test Results

The latest test execution completed successfully.

| Metric | Result |
|---|---:|
| Test Files Passed | 12 |
| Tests Passed | 96 |
| Tests Failed | 0 |

**All 96 automated tests passed across 12 test files.**

The test suite covers:

- Authentication and login.
- Request validation.
- Authentication middleware.
- Admin authorization middleware.
- Event controller and event model.
- Booking controller and booking model.
- Booking history.
- Application health-check endpoint.

## Engineering Practices

The project follows these engineering practices:

- Modular project structure.
- Separation of routes, controllers, models, and middleware.
- Input validation using Zod.
- Password hashing using bcryptjs.
- JWT-based authentication.
- Role-based authorization.
- Atomic seat availability updates.
- Error handling and appropriate HTTP status codes.
- Automated testing using Vitest and Supertest.
- Environment variables for sensitive configuration.

## Deployment

The application is deployed using:

- **Frontend:** Vercel
- **Backend:** Render
- **Database:** MongoDB Atlas

Live application: https://eventify-nine-psi.vercel.app/

## My AI Usage

AI tools were used as development assistants during this assessment.

AI assistance included:

- Understanding backend architecture and REST API design.
- Discussing implementation approaches.
- Understanding authentication and authorization.
- Debugging errors and understanding their causes.
- Reviewing test cases and validation logic.
- Improving code readability and documentation.

AI-assisted suggestions and code were reviewed, understood, tested, and integrated by the developer.

The `prompts/` directory contains assessment-related AI conversation records. These records are provided to document the AI-assisted development process.

AI assistance was used as a learning and development aid. The developer remains responsible for the final implementation and submitted work.

## Project Status

**Backend:** Implemented and deployed. The latest automated test execution passed all 96 tests across 12 test files.

**Frontend:** Implemented and deployed.

**Database:** Connected using MongoDB Atlas.

**Documentation:** Project setup, API information, screenshots, testing results, and AI usage documented.

## Author

Developed as part of the Incubyte Event Ticket Booking System assessment.