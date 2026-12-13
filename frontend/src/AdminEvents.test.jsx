import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import AdminEvents from "./AdminEvents";
import { apiRequest } from "./lib/api";

vi.mock("./lib/api", () => ({
  apiRequest: vi.fn(),
}));

const mockEvents = [
  {
    id: "event-1",
    event_code: "EVT001",
    name: "Music Festival",
    venue: "Delhi",
    category: "Music",
    event_datetime: "2027-05-01T18:00:00",
    ticket_price: "500.00",
    available_seats: 100,
  },
];

describe("Admin Event Management", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    apiRequest.mockResolvedValue(mockEvents);
  });

  it("edits an existing event", async () => {
  const user = userEvent.setup();

  apiRequest
    .mockResolvedValueOnce(mockEvents)
    .mockResolvedValueOnce({})
    .mockResolvedValueOnce([
      {
        ...mockEvents[0],
        name: "Updated Music Festival",
      },
    ]);

  render(<AdminEvents />);

  await screen.findByText("Music Festival");

  await user.click(
    screen.getByRole("button", { name: /edit/i })
  );

  const nameInput = screen.getByLabelText(/^event name/i);

  await user.clear(nameInput);
  await user.type(nameInput, "Updated Music Festival");

  await user.click(
    screen.getByRole("button", { name: /save event/i })
  );

  await waitFor(() => {
    expect(apiRequest).toHaveBeenCalledWith(
      "/api/events/event-1",
      expect.objectContaining({
        method: "PUT",
        body: expect.stringContaining("Updated Music Festival"),
      })
    );
  });
});

  it("loads and displays events", async () => {
    render(<AdminEvents />);

    expect(
      await screen.findByText("Music Festival")
    ).toBeInTheDocument();
  });

  it("creates an event", async () => {
    const user = userEvent.setup();

    apiRequest
      .mockResolvedValueOnce(mockEvents)
      .mockResolvedValueOnce({ id: "event-2" })
      .mockResolvedValueOnce(mockEvents);

    render(<AdminEvents />);

    await user.click(
      await screen.findByRole("button", { name: /create event/i })
    );

    await user.type(screen.getByLabelText(/event code/i), "EVT002");
    await user.type(screen.getByLabelText(/^event name/i), "Tech Summit");
    await user.type(screen.getByLabelText(/venue/i), "Noida");
    await user.type(screen.getByLabelText(/category/i), "Technology");
    await user.type(
      screen.getByLabelText(/event date and time/i),
      "2027-06-01T10:00"
    );
    await user.type(screen.getByLabelText(/ticket price/i), "750");
    await user.type(screen.getByLabelText(/available seats/i), "200");

    await user.click(
      screen.getByRole("button", { name: /save event/i })
    );

    await waitFor(() => {
      expect(apiRequest).toHaveBeenCalledWith(
        "/api/events",
        expect.objectContaining({
          method: "POST",
          body: expect.stringContaining("EVT002"),
        })
      );
    });
  });

  it("deletes an event", async () => {
    const user = userEvent.setup();

    apiRequest
      .mockResolvedValueOnce(mockEvents)
      .mockResolvedValueOnce({})
      .mockResolvedValueOnce([]);

    render(<AdminEvents />);

    await screen.findByText("Music Festival");

    await user.click(
      screen.getByRole("button", { name: /delete/i })
    );

    await waitFor(() => {
      expect(apiRequest).toHaveBeenCalledWith(
        "/api/events/event-1",
        { method: "DELETE" }
      );
    });
  });

  it("allows adding seats to an event", async () => {
    const user = userEvent.setup();

    apiRequest
      .mockResolvedValueOnce(mockEvents)
      .mockResolvedValueOnce({})
      .mockResolvedValueOnce(mockEvents);

    render(<AdminEvents />);

    await screen.findByText("Music Festival");

    await user.type(
      screen.getByLabelText(/additional seats/i),
      "50"
    );

    await user.click(
      screen.getByRole("button", { name: /add seats/i })
    );

    await waitFor(() => {
      expect(apiRequest).toHaveBeenCalledWith(
        "/api/events/event-1/add-seats",
        expect.objectContaining({
          method: "POST",
          body: JSON.stringify({ seats: 50 }),
        })
      );
    });
  });

  it("displays an error when events cannot be loaded", async () => {
    apiRequest.mockRejectedValueOnce(
      new Error("Unable to load events")
    );

    render(<AdminEvents />);

    expect(
      await screen.findByText("Unable to load events")
    ).toBeInTheDocument();
  });
});