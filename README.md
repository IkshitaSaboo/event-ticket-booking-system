Eventora – Event Ticket Booking System

A full-stack event ticket booking application built as part of the Incubyte TDD Kata assessment. Eventora allows users to explore upcoming events, book tickets, manage their bookings, and cancel eligible bookings. Administrators can manage events and ticket availability.

Features

Authentication and Authorization

- User registration and login.
- JWT-based authentication.
- Role-based access control for administrators and normal users.
- Secure password hashing.

Event Management

- View upcoming events.
- Search for events.
- Admin event creation, editing, and deletion.
- Add seats to existing events.
- Unique event-code validation.

Ticket Booking

- Book multiple tickets for an event.
- Validate ticket quantity and seat availability.
- Prevent booking for events that have already started.
- Automatically update available seats after booking.
- Store the ticket price at booking time.

My Bookings

- View personal bookings.
- Display event name, venue, date, ticket quantity, and booking price.
- Cancel eligible bookings.
- Restore seats after successful cancellation.
- Prevent repeated or unauthorized cancellations.

Technology Stack

Backend

- Python 3.14.2
- FastAPI
- SQLAlchemy
- PostgreSQL
- Alembic
- JWT authentication
- Pytest and HTTPX

Frontend

- React 19
- Vite
- Tailwind CSS 4
- Vitest
- React Testing Library

Project Structure

event-ticket-booking/
├── backend/
│   ├── app/
│   │   ├── api/
│   │   │   └── routes/
│   │   │       ├── auth.py
│   │   │       ├── booking.py
│   │   │       └── events.py
│   │   ├── core/
│   │   ├── db/
│   │   ├── models/
│   │   ├── schemas/
│   │   ├── services/
│   │   ├── main.py
│   ├── migrations/
│   ├── tests/
│   │   ├── integration/
│   │   └── unit/
│   ├── alembic.ini
│   └── requirements.txt
│
├── frontend/
│   ├── src/
│   │   ├── assets/
│   │   ├── lib/
│   │   ├── AdminEvents.jsx
│   │   ├── MyBookings.jsx
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── package.json
│   └── index.html
│
├── prompts/
├── README.md
└── .gitignore

Prerequisites

Install the following before running the application:

- Python 3.14.2
- Node.js and npm
- PostgreSQL
- Git

Backend Setup

1. Open a terminal and navigate to the backend directory.

cd backend

2. Create and activate a virtual environment.

python -m venv .venv

On Windows Git Bash:

source .venv/Scripts/activate

3. Install dependencies.

pip install -r requirements.txt

4. Create a PostgreSQL database for the application.

Example database name:

event_booking_db

5. Configure the backend environment variables in a ".env" file using the variable names expected by "app/core/config.py". Add the PostgreSQL connection string and authentication settings. Do not commit real credentials or secret keys.

6. Apply database migrations.

alembic upgrade head

7. Start the backend server.

uvicorn app.main:app --reload

The backend runs locally at:

http://127.0.0.1:8000

FastAPI interactive API documentation:

http://127.0.0.1:8000/docs

Frontend Setup

Open a separate terminal.

1. Navigate to the frontend directory.

cd frontend

2. Install dependencies.

npm install

3. Start the development server.

npm run dev

The frontend runs locally at:

http://localhost:5173

Running Tests

Backend Tests

From the backend directory:

PYTHONPATH=. pytest -v

Latest verified result: 53 tests passed.

Frontend Tests

From the frontend directory:

npm run test:run

Latest verified result: 23 tests passed.

Test Summary

Test suite| Result
Backend| 53 passed
Frontend| 23 passed
Total| 76 passed

Application Screenshots

Screenshots of the completed application will be added here.

- Registration and Login
- Upcoming Events Dashboard
- Event Search
- Admin Event Management
- My Bookings
- Booking Cancellation

My AI Usage

ChatGPT was used as an AI assistance tool during the development of this project.

It was used to:

- Understand and break down the assessment requirements.
- Discuss backend architecture, database relationships, and API design.
- Assist with planning the implementation using the Test-Driven Development approach.
- Help understand and debug errors encountered during implementation.
- Review code changes and suggest improvements.
- Assist with frontend functionality and user-interface debugging.
- Help prepare test scenarios and review business-rule validation.
- Assist with documentation and project organization.

AI-generated suggestions were reviewed and tested during implementation. I ran the backend and frontend test suites, manually verified application workflows, and checked the behaviour of authentication, event management, booking, and cancellation.

Reflection

Using AI assistance helped me understand unfamiliar implementation details, identify possible issues, and work through debugging more efficiently. It also helped me think about edge cases and the importance of testing business rules. I learned that AI suggestions should not be accepted blindly: changes need to be reviewed, executed, and tested to ensure they work correctly with the existing application.

Repository

GitHub: https://github.com/IkshitaSaboo/event-ticket-booking-system

Future Improvements

- Deploy the application to a cloud hosting platform.
- Add additional event filtering options.
- Improve the application with further usability enhancements.

---

Developed as part of the Incubyte TDD Kata – Event Ticket Booking System assessment.