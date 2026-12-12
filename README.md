# Event Ticket Booking System

A full-stack Event Ticket Booking System developed as part of the Incubyte Software Engineering Assessment.

The application provides REST APIs for user authentication, event management, ticket booking, booking history, and cancellation. Administrators can manage events and available seats, while authenticated users can discover events and book tickets.

## Table of Contents

- [Project Overview](#project-overview)
- [Technology Stack](#technology-stack)
- [Features](#features)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [Environment Configuration](#environment-configuration)
- [Running the Application](#running-the-application)
- [API Documentation](#api-documentation)
- [Testing](#testing)
- [Engineering Practices](#engineering-practices)
- [My AI Usage](#my-ai-usage)
- [Project Status](#project-status)

## Project Overview

The Event Ticket Booking System is designed to simplify event discovery and ticket reservations.

The backend follows a modular REST API architecture built with Node.js, Express.js, and MongoDB.

The application implements authentication, role-based authorization, event management, ticket booking, seat availability management, and booking cancellation.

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

- React.js
- Vite
- JavaScript
- CSS

## Features

### 1. Authentication and Authorization

- User registration.
- User login.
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

Event information includes:

- Event code
- Event name
- Venue
- Category
- Date and time
- Ticket price
- Total seats
- Available seats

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
│   │   │   └── db.js
│   │   │
│   │   ├── controllers/
│   │   │   ├── auth.controller.js
│   │   │   ├── booking.controller.js
│   │   │   └── event.controller.js
│   │   │
│   │   ├── middleware/
│   │   │   ├── auth.middleware.js
│   │   │   └── admin.middleware.js
│   │   │
│   │   ├── models/
│   │   │   ├── user.model.js
│   │   │   ├── event.model.js
│   │   │   └── booking.model.js
│   │   │
│   │   ├── routes/
│   │   │   ├── auth.routes.js
│   │   │   ├── event.routes.js
│   │   │   └── booking.routes.js
│   │   │
│   │   ├── validators/
│   │   │   ├── user.validator.js
│   │   │   └── event.validator.js
│   │   │
│   │   ├── app.js
│   │   └── server.js
│   │
│   ├── tests/
│   ├── package.json
│   ├── package-lock.json
│   └── .env.example
│
├── frontend/
│   ├── public/
│   ├── src/
│   ├── package.json
│   └── index.html
│
├── prompts/
│   └── .gitkeep
│
├── .gitignore
└── README.md
```

## Getting Started

### Prerequisites

Install the following before running the application:

- Node.js
- npm
- MongoDB
- Git

### 1. Clone the Repository

```bash
git clone <your-repository-url>
cd event-ticket-booking
```

### 2. Install Backend Dependencies

```bash
cd backend
npm install
```

## Environment Configuration

Create a `.env` file inside the `backend` directory.

```env
PORT=8000
MONGO_URI=mongodb://127.0.0.1:27017/event_ticket_booking
JWT_SECRET=your_secure_secret_key
JWT_EXPIRES_IN=1d
```

Replace `your_secure_secret_key` with a strong secret of your own.

**Important:** Never commit your `.env` file or expose credentials in the repository.

## Running the Application

### 1. Start MongoDB

Make sure your MongoDB service is running locally.

### 2. Start Backend Server

From the `backend` directory:

```bash
npm run dev
```

The backend server runs at:

```text
http://localhost:8000
```

The API health-check endpoint is:

```text
GET http://localhost:8000/
```

### 3. Start Frontend

Open another terminal and navigate to the frontend directory:

```bash
cd frontend
npm install
npm run dev
```

Vite will display the frontend development URL in the terminal.

## API Documentation

Base URL:

```text
http://localhost:8000/api
```

All protected routes require a valid JWT access token.

### Authentication APIs

| Method | Endpoint         | Description                   |
| ------ | ---------------- | ----------------------------- |
| POST   | `/auth/register` | Register a new user           |
| POST   | `/auth/login`    | Authenticate an existing user |

### Event APIs

| Method | Endpoint                | Access             |
| ------ | ----------------------- | ------------------ |
| POST   | `/events`               | Admin              |
| GET    | `/events`               | Authenticated user |
| GET    | `/events/search`        | Authenticated user |
| PUT    | `/events/:id`           | Admin              |
| DELETE | `/events/:id`           | Admin              |
| POST   | `/events/:id/book`      | Authenticated user |
| POST   | `/events/:id/add-seats` | Admin              |

### Booking APIs

| Method | Endpoint               | Description                       |
| ------ | ---------------------- | --------------------------------- |
| GET    | `/bookings/me`         | Retrieve personal booking history |
| POST   | `/bookings/:id/cancel` | Cancel a booking                  |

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

### Latest Recorded Test Results

| Metric            | Result |
| ----------------- | -----: |
| Test Files Passed |     12 |
| Tests Passed      |     81 |
| Tests Failed      |      0 |

The existing test suite covers:

- Authentication and login.
- Request validation.
- Authentication middleware.
- Admin authorization middleware.
- Event controller and event model.
- Booking controller and booking model.
- Booking history.
- Application health-check endpoint.

These results represent the latest recorded test execution and should be updated after subsequent test runs.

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

## My AI Usage

AI tools were used as development assistants during this assessment.

AI assistance included:

- Understanding backend architecture and REST API design.
- Discussing implementation approaches.
- Understanding authentication and authorization.
- Debugging errors and understanding their causes.
- Reviewing test cases and validation logic.
- Improving code readability and documentation.

All AI-assisted suggestions and code were reviewed, understood, tested, and integrated by the developer.

The `prompts/` directory is maintained to provide the relevant AI conversation history as required by the assessment.

AI assistance was used as a learning and development aid. The developer remains responsible for the final implementation and submitted work.

## Project Status

**Backend:** Core API functionality implemented. The latest recorded automated test run passed all 81 tests across 12 test files.

**Frontend:** Initial React and Vite project setup completed. User interface development and backend integration are in progress.

**Documentation:** Initial project documentation prepared. Further updates will be made as development progresses.

## Author

Developed as part of the Incubyte Event Ticket Booking System assessment.
