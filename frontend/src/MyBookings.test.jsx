import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import MyBookings from "./MyBookings";
import { apiRequest } from "./lib/api";

vi.mock("./lib/api", () => ({
  apiRequest: vi.fn(),
}));

const mockBookings = [
  {
    id: "booking-1",
    user_id: "user-1",
    event_id: "event-1",
    tickets: 2,
    unit_price_at_booking: "500.00",
    total_price: "1000.00",
    booked_at: "2026-12-13T10:00:00Z",
    status: "confirmed",
  },
  {
    id: "booking-2",
    user_id: "user-1",
    event_id: "event-2",
    tickets: 1,
    unit_price_at_booking: "750.00",
    total_price: "750.00",
    booked_at: "2026-12-13T11:00:00Z",
    status: "cancelled",
  },
];

describe("My Bookings", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("loads and displays the user's bookings", async () => {
    apiRequest.mockResolvedValue(mockBookings);

    render(<MyBookings />);

    expect(
      await screen.findByText("booking-1")
    ).toBeInTheDocument();

    expect(screen.getByText("booking-2")).toBeInTheDocument();
    expect(screen.getByText("Confirmed")).toBeInTheDocument();
    expect(screen.getByText("Cancelled")).toBeInTheDocument();

    expect(apiRequest).toHaveBeenCalledWith("/api/bookings/me");
  });

  it("displays a message when the user has no bookings", async () => {
    apiRequest.mockResolvedValue([]);

    render(<MyBookings />);

    expect(
      await screen.findByText(/no bookings found/i)
    ).toBeInTheDocument();
  });

  it("allows the user to cancel a confirmed booking", async () => {
    const user = userEvent.setup();

    apiRequest
      .mockResolvedValueOnce([mockBookings[0]])
      .mockResolvedValueOnce({
        ...mockBookings[0],
        status: "cancelled",
      });

    render(<MyBookings />);

    const bookingId = await screen.findByText("booking-1");
    const bookingCard = bookingId.closest("article");

    await user.click(
      within(bookingCard).getByRole("button", {
        name: /cancel booking/i,
      })
    );

    await waitFor(() => {
      expect(apiRequest).toHaveBeenCalledWith(
        "/api/bookings/booking-1/cancel",
        { method: "POST" }
      );
    });

    expect(
      await within(bookingCard).findByText("Cancelled")
    ).toBeInTheDocument();
  });

  it("does not show a cancel button for an already cancelled booking", async () => {
    apiRequest.mockResolvedValue([mockBookings[1]]);

    render(<MyBookings />);

    const bookingId = await screen.findByText("booking-2");
    const bookingCard = bookingId.closest("article");

    expect(
      within(bookingCard).queryByRole("button", {
        name: /cancel booking/i,
      })
    ).not.toBeInTheDocument();
  });

  it("displays an error when bookings cannot be loaded", async () => {
    apiRequest.mockRejectedValue(new Error("Unable to load bookings"));

    render(<MyBookings />);

    expect(
      await screen.findByText("Unable to load bookings")
    ).toBeInTheDocument();
  });
});