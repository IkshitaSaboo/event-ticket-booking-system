import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import App from "./App";
import { apiRequest } from "./lib/api";

vi.mock("./lib/api", () => ({
  apiRequest: vi.fn(),
}));

const mockUser = {
  id: "user-1",
  name: "Test User",
  email: "test@example.com",
  role: "user",
};

const mockEvents = [
  {
    id: "event-1",
    event_code: "EVT001",
    name: "Music Festival",
    venue: "Delhi",
    category: "Music",
    event_datetime: "2027-05-01T18:00:00Z",
    ticket_price: "500.00",
    available_seats: 100,
  },
  {
    id: "event-2",
    event_code: "EVT002",
    name: "Tech Conference",
    venue: "Noida",
    category: "Technology",
    event_datetime: "2027-06-01T10:00:00Z",
    ticket_price: "750.00",
    available_seats: 50,
  },
];

async function loginAndLoadEvents(events = mockEvents) {
  const user = userEvent.setup();

  apiRequest.mockImplementation((endpoint, options = {}) => {
    if (endpoint === "/api/auth/login") {
      return Promise.resolve({ access_token: "test-token" });
    }

    if (endpoint === "/api/auth/me") {
      return Promise.resolve(mockUser);
    }

    if (endpoint.startsWith("/api/events/search")) {
      const queryString = endpoint.split("?")[1] || "";
      const params = new URLSearchParams(queryString);
      const term = (params.get("name") || "").toLowerCase();

      return Promise.resolve(
        events.filter((event) =>
          [event.name, event.venue, event.category].some((value) =>
            value.toLowerCase().includes(term)
          )
        )
      );
    }

    if (endpoint === "/api/events") {
      return Promise.resolve(events);
    }

    if (
      endpoint === "/api/events/event-1/book" &&
      options.method === "POST"
    ) {
      return Promise.resolve({
        id: "booking-1",
        event_id: "event-1",
        tickets: 2,
        total_price: "1000.00",
        status: "confirmed",
      });
    }

    return Promise.reject(
      new Error(`Unexpected API endpoint: ${endpoint}`)
    );
  });

  render(<App />);

  await user.type(
    screen.getByLabelText(/email address/i),
    "test@example.com"
  );

  await user.type(
    screen.getByLabelText(/password/i),
    "Password123!"
  );

  await user.click(
    screen.getByRole("button", { name: /sign in/i })
  );

  await screen.findByRole("heading", {
    name: "Upcoming Events",
    exact: true,
  });

  return user;
}

describe("Upcoming Events Dashboard", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it("displays the login form", () => {
    render(<App />);

    expect(
      screen.getByRole("heading", {
        name: /sign in to your account/i,
      })
    ).toBeInTheDocument();

    expect(
      screen.getByLabelText(/email address/i)
    ).toBeInTheDocument();

    expect(
      screen.getByLabelText(/password/i)
    ).toBeInTheDocument();
  });

  it("displays upcoming events after successful login", async () => {
    await loginAndLoadEvents();

    expect(
      await screen.findByRole("heading", { name: "Music Festival" })
    ).toBeInTheDocument();

    expect(
      screen.getByRole("heading", { name: "Tech Conference" })
    ).toBeInTheDocument();

    expect(screen.getByText("Delhi")).toBeInTheDocument();
    expect(screen.getByText("Noida")).toBeInTheDocument();
  });

  it("displays an empty message when no events are available", async () => {
    await loginAndLoadEvents([]);

    expect(
      await screen.findByText(/no upcoming events/i)
    ).toBeInTheDocument();
  });

  it("searches events using the selected filters", async () => {
    const user = await loginAndLoadEvents();

    const searchInput = screen.getByPlaceholderText(
      /search by event name, venue, or category/i
    );

    await user.type(searchInput, "Music");

    await user.click(
      screen.getByRole("button", { name: /^search$/i })
    );

    await waitFor(() => {
      expect(apiRequest).toHaveBeenCalledWith(
        expect.stringContaining("/api/events/search")
      );
    });

    expect(
      await screen.findByRole("heading", { name: "Music Festival" })
    ).toBeInTheDocument();

    expect(
      screen.queryByRole("heading", { name: "Tech Conference" })
    ).not.toBeInTheDocument();
  });

  it("allows a user to book tickets for an available event", async () => {
    const user = await loginAndLoadEvents();

    const musicFestivalHeading = screen.getByRole("heading", {
      name: "Music Festival",
    });

    const musicFestivalCard = musicFestivalHeading.closest("article");
    const event = within(musicFestivalCard);

    const quantityInput = event.getByLabelText(
      /tickets for music festival/i
    );

    await user.clear(quantityInput);
    await user.type(quantityInput, "2");

    const bookButton = event.getByRole("button", {
      name: /book tickets/i,
    });

    expect(bookButton).toBeEnabled();

    await user.click(bookButton);

    await waitFor(() => {
      expect(apiRequest).toHaveBeenCalledWith(
        "/api/events/event-1/book",
        expect.objectContaining({
          method: "POST",
          body: JSON.stringify({ tickets: 2 }),
        })
      );
    });

    expect(
      await screen.findByText(/booking confirmed/i)
    ).toBeInTheDocument();
  });

  it("disables booking when an event is sold out", async () => {
    const soldOutEvents = [
      { ...mockEvents[0], available_seats: 0 },
    ];

    await loginAndLoadEvents(soldOutEvents);

    expect(
      screen.getByRole("button", { name: /sold out/i })
    ).toBeDisabled();
  });

  it("does not allow booking more tickets than available seats", async () => {
    const limitedEvents = [
      { ...mockEvents[0], available_seats: 1 },
    ];

    const user = await loginAndLoadEvents(limitedEvents);

    const quantityInput = screen.getByLabelText(
      /tickets for music festival/i
    );

    await user.clear(quantityInput);
    await user.type(quantityInput, "2");

    const musicFestivalCard = quantityInput.closest("article");
    const event = within(musicFestivalCard);

    expect(
      event.getByRole("button", { name: /book tickets/i })
    ).toBeDisabled();
  });
}); 