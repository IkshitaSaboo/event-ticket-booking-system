Eventora – Test Report

1. Overview

This document summarizes the backend and frontend testing performed for the Event Ticket Booking System developed as part of the Incubyte TDD Kata assessment.

The application was tested using automated unit tests, integration tests, and manual functional verification.

2. Backend Testing

Testing framework: Pytest

Additional tools: HTTPX, pytest-cov

Test command:

PYTHONPATH=. pytest -v

Result: 53 tests passed.

Backend testing covers the following areas:

- User authentication and registration.
- Authorization and role-based access control.
- Event creation and management.
- Booking validation.
- Ticket quantity and seat availability validation.
- Booking cancellation.
- Event and booking business rules.

3. Frontend Testing

Testing framework: Vitest

Additional tools: React Testing Library

Test command:

npm run test:run

Result: 23 tests passed.

Frontend testing covers:

- Application rendering.
- User-facing functionality.
- Admin event management.
- My Bookings functionality.
- Booking-related interactions.

4. Test Summary

Test suite| Tests passed
Backend| 53
Frontend| 23
Total| 76

All 76 automated tests passed during the final verification.

5. Manual Functional Verification

The following workflows were manually verified in the running application:

Authentication and Roles

- Normal user registration and login.
- Admin login.
- Normal users cannot access admin-only functionality.
- Admin users can access event management functionality.

Event Management

- Creating events.
- Editing existing events.
- Adding seats.
- Deleting eligible events.
- Duplicate event-code validation.

Ticket Booking

- Booking tickets for multiple events.
- Validating ticket quantities.
- Rejecting invalid booking quantities.
- Preventing bookings when sufficient seats are unavailable.
- Preventing bookings for events that have already started.
- Updating available seats after booking.

Booking Cancellation

- Viewing personal bookings.
- Displaying event names and details in My Bookings.
- Cancelling eligible bookings.
- Preventing repeated cancellation.
- Preventing cancellation by unauthorized users.
- Preventing cancellation after an event has started.
- Restoring available seats after cancellation.

Price Validation

- Verifying that the original ticket price remains stored in an existing booking even after the event ticket price is updated.

6. Final Result

The backend and frontend automated test suites completed successfully, with 76 tests passing in total.

Manual verification of the major application workflows was also completed.

Final status: Testing completed successfully.