import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import App from "./App";
import { apiRequest } from "./lib/api";

vi.mock("./lib/api", () => ({
  apiRequest: vi.fn(),
}));

describe("Upcoming Events Dashboard", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
  });

  async function loginAndLoadEvents(events) {
    const user = userEvent.setup();

    apiRequest.mockImplementation((endpoint) => {
      if (endpoint === "/api/auth/login") {
        return Promise.resolve({ access_token: "test-token" });
      }

      if (endpoint === "/api/auth/me") {
        return Promise.resolve({
          id: "user-1",
          name: "Test User",
          email: "test@example.com",
          role: "user",
        });
      }

      if (endpoint === "/api/events") {
        return Promise.resolve(events);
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
      "password123"
    );

    await user.click(
      screen.getByRole("button", { name: /sign in/i })
    );

    return user;
  }

  it("displays upcoming events after successful login", async () => {
    await loginAndLoadEvents([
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
    ]);

    expect(
      await screen.findByText("Music Festival")
    ).toBeInTheDocument();

    expect(screen.getByText("Delhi")).toBeInTheDocument();
    expect(screen.getByText(/100/)).toBeInTheDocument();
  });

  it("displays an empty message when no events are available", async () => {
    await loginAndLoadEvents([]);

    expect(
      await screen.findByText(/no upcoming events/i)
    ).toBeInTheDocument();
  });
});