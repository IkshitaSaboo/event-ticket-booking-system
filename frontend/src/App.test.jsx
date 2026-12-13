import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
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

  apiRequest.mockImplementation((endpoint) => {
    if (endpoint === "/api/auth/login") {
      return Promise.resolve({ access_token: "test-token" });
    }

    if (endpoint === "/api/auth/me") {
      return Promise.resolve(mockUser);
    }

    if (endpoint === "/api/events") {
      return Promise.resolve(events);
    }

    if (endpoint.startsWith("/api/events/search")) {
      const params = new URLSearchParams(endpoint.split("?")[1]);
      const term = (params.get("name") || "").toLowerCase();

      return Promise.resolve(
        events.filter(
          (event) =>
            event.name.toLowerCase().includes(term) ||
            event.venue.toLowerCase().includes(term) ||
            event.category.toLowerCase().includes(term)
        )
      );
    }

    return Promise.reject(new Error("Unexpected API endpoint"));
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
});