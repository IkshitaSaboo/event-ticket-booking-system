import { useEffect, useState } from "react";
import { apiRequest } from "./lib/api";
import MyBookings from "./MyBookings";
import AdminEvents from "./AdminEvents";

export default function App() {
  const [page, setPage] = useState("login");
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(false);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const [events, setEvents] = useState([]);
  const [loadingEvents, setLoadingEvents] = useState(false);
  const [eventsError, setEventsError] = useState("");

  const [activeView, setActiveView] = useState("events");
  const [searchTerm, setSearchTerm] = useState("");
  const [searching, setSearching] = useState(false);
  const [quantities, setQuantities] = useState({});
  const [bookingEvent, setBookingEvent] = useState(null);
  const [bookingMessage, setBookingMessage] = useState("");

  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
  });

  useEffect(() => {
    const token = localStorage.getItem("access_token");

    if (!token) {
      setCheckingAuth(false);
      return;
    }

    apiRequest("/api/auth/me")
      .then(setUser)
      .catch(() => localStorage.removeItem("access_token"))
      .finally(() => setCheckingAuth(false));
  }, []);

  useEffect(() => {
    if (!user) return;

    let active = true;

    async function loadEvents() {
      setLoadingEvents(true);
      setEventsError("");

      try {
        const data = await apiRequest("/api/events");

        if (active) {
          setEvents(Array.isArray(data) ? data : []);
        }
      } catch (err) {
        if (active) setEventsError(err.message);
      } finally {
        if (active) setLoadingEvents(false);
      }
    }

    loadEvents();

    return () => {
      active = false;
    };
  }, [user]);

  function handleChange(event) {
    setForm({
      ...form,
      [event.target.name]: event.target.value,
    });
    setError("");
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setLoading(true);
    setError("");
    setSuccess("");

    try {
      if (page === "register") {
        await apiRequest("/api/auth/register", {
          method: "POST",
          body: JSON.stringify({
            name: form.name.trim(),
            email: form.email.trim(),
            password: form.password,
          }),
        });

        setSuccess("Account created successfully. Please log in.");
        setForm({
          name: "",
          email: form.email,
          password: "",
        });
        setPage("login");
      } else {
        const data = await apiRequest("/api/auth/login", {
          method: "POST",
          body: JSON.stringify({
            email: form.email.trim(),
            password: form.password,
          }),
        });

        localStorage.setItem("access_token", data.access_token);
        const currentUser = await apiRequest("/api/auth/me");
        setUser(currentUser);
        setActiveView("events");
      }
    } catch (err) {
      localStorage.removeItem("access_token");
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  async function handleSearch(event) {
    event.preventDefault();

    setLoadingEvents(true);
    setEventsError("");
    setSearching(Boolean(searchTerm.trim()));

    try {
      const endpoint = searchTerm.trim()
        ? `/api/events/search?${new URLSearchParams({
            name: searchTerm.trim(),
          })}`
        : "/api/events";

      const data = await apiRequest(endpoint);
      setEvents(Array.isArray(data) ? data : []);
    } catch (err) {
      setEventsError(err.message);
    } finally {
      setLoadingEvents(false);
    }
  }

  async function clearSearch() {
    setSearchTerm("");
    setSearching(false);
    setLoadingEvents(true);
    setEventsError("");

    try {
      const data = await apiRequest("/api/events");
      setEvents(Array.isArray(data) ? data : []);
    } catch (err) {
      setEventsError(err.message);
    } finally {
      setLoadingEvents(false);
    }
  }

  function updateQuantity(eventId, value) {
    setQuantities((previous) => ({
      ...previous,
      [eventId]: value,
    }));
  }

  async function handleBooking(eventItem) {
    const tickets = Number(quantities[eventItem.id] ?? 1);

    if (
      !Number.isInteger(tickets) ||
      tickets < 1 ||
      tickets > eventItem.available_seats
    ) {
      setBookingMessage("Please enter a valid ticket quantity.");
      return;
    }

    setBookingEvent(eventItem.id);
    setBookingMessage("");

    try {
      await apiRequest(`/api/events/${eventItem.id}/book`, {
        method: "POST",
        body: JSON.stringify({ tickets }),
      });

      setBookingMessage("Booking confirmed!");

      const endpoint =
        searching && searchTerm.trim()
          ? `/api/events/search?${new URLSearchParams({
              name: searchTerm.trim(),
            })}`
          : "/api/events";

      const updatedEvents = await apiRequest(endpoint);
      setEvents(Array.isArray(updatedEvents) ? updatedEvents : []);

      setQuantities((previous) => ({
        ...previous,
        [eventItem.id]: 1,
      }));
    } catch (err) {
      setBookingMessage(err.message);
    } finally {
      setBookingEvent(null);
    }
  }

  function handleLogout() {
    localStorage.removeItem("access_token");
    setUser(null);
    setEvents([]);
    setSearchTerm("");
    setSearching(false);
    setQuantities({});
    setBookingMessage("");
    setForm({
      name: "",
      email: "",
      password: "",
    });
    setPage("login");
    setActiveView("events");
    setSuccess("");
    setError("");
    setEventsError("");
  }

  function formatDate(dateString) {
    return new Date(dateString).toLocaleString("en-IN", {
      dateStyle: "medium",
      timeStyle: "short",
    });
  }

  if (checkingAuth) {
    return (
      <div className="min-h-screen grid place-items-center bg-slate-50">
        <p className="text-slate-600">Loading your account...</p>
      </div>
    );
  }

  if (user) {
    return (
      <div className="min-h-screen bg-slate-50">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b bg-white px-6 py-5">
          <h1 className="text-xl font-bold text-indigo-700">Eventora</h1>

          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={() => setActiveView("events")}
              className={`rounded-lg px-4 py-2 text-sm font-medium ${
                activeView === "events"
                  ? "bg-indigo-100 text-indigo-700"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              Upcoming Events
            </button>

            <button
              onClick={() => setActiveView("bookings")}
              className={`rounded-lg px-4 py-2 text-sm font-medium ${
                activeView === "bookings"
                  ? "bg-indigo-100 text-indigo-700"
                  : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              My Bookings
            </button>

            {user.role === "admin" && (
              <button
                onClick={() => setActiveView("admin")}
                className={`rounded-lg px-4 py-2 text-sm font-medium ${
                  activeView === "admin"
                    ? "bg-indigo-100 text-indigo-700"
                    : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                Admin
              </button>
            )}

            <span className="hidden text-sm text-slate-600 sm:inline">
              {user.name}
            </span>

            <button
              onClick={handleLogout}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium hover:bg-slate-100"
            >
              Log out
            </button>
          </div>
        </header>

        <main className="mx-auto max-w-6xl px-6 py-10">
          {activeView === "bookings" ? (
            <MyBookings />
          ) : activeView === "admin" && user.role === "admin" ? (
            <AdminEvents />
          ) : (
            <>
              <section className="rounded-2xl bg-indigo-700 px-8 py-10 text-white">
                <p className="text-sm font-semibold uppercase tracking-wider text-indigo-200">
                  Discover. Book. Experience.
                </p>

                <h2 className="mt-3 text-3xl font-bold">
                  Hello, {user.name}!
                </h2>

                <p className="mt-3 text-indigo-100">
                  Discover upcoming events and find your next great experience.
                </p>
              </section>

              <section className="mt-10">
                <h2 className="text-2xl font-bold text-slate-900">
                  Upcoming Events
                </h2>

                <p className="mt-1 text-sm text-slate-600">
                  Explore events and reserve your seats.
                </p>

                <form
                  onSubmit={handleSearch}
                  className="mt-6 flex flex-col gap-3 sm:flex-row"
                >
                  <input
                    type="search"
                    value={searchTerm}
                    onChange={(event) => setSearchTerm(event.target.value)}
                    placeholder="Search by event name, venue, or category"
                    aria-label="Search events"
                    className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-4 py-3 outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100"
                  />

                  <button
                    type="submit"
                    disabled={loadingEvents}
                    className="rounded-lg bg-indigo-600 px-6 py-3 font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
                  >
                    Search
                  </button>

                  {searching && (
                    <button
                      type="button"
                      onClick={clearSearch}
                      className="rounded-lg border border-slate-300 px-5 py-3 font-medium text-slate-700 hover:bg-slate-100"
                    >
                      Clear
                    </button>
                  )}
                </form>

                {bookingMessage && (
                  <p
                    role="status"
                    className="mt-4 text-sm font-medium text-indigo-700"
                  >
                    {bookingMessage}
                  </p>
                )}

                {loadingEvents && (
                  <p role="status" className="mt-8 text-slate-600">
                    Loading events...
                  </p>
                )}

                {eventsError && (
                  <div
                    role="alert"
                    className="mt-8 rounded-lg bg-red-50 p-4 text-red-700"
                  >
                    {eventsError}
                  </div>
                )}

                {!loadingEvents && !eventsError && events.length === 0 && (
                  <div className="mt-8 rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center">
                    <h3 className="text-lg font-semibold text-slate-800">
                      {searching ? "No matching events" : "No upcoming events"}
                    </h3>

                    <p className="mt-2 text-sm text-slate-500">
                      {searching
                        ? "Try another search term."
                        : "Please check back later for new events."}
                    </p>
                  </div>
                )}

                {!loadingEvents && !eventsError && events.length > 0 && (
                  <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
                    {events.map((event) => {
                      const quantity = Number(
                        quantities[event.id] ?? 1
                      );

                      const soldOut = event.available_seats <= 0;

                      const eventStarted =
                        new Date(event.event_datetime).getTime() <=
                        Date.now();

                      const invalidQuantity =
                        !Number.isInteger(quantity) ||
                        quantity < 1 ||
                        quantity > event.available_seats;

                      return (
                        <article
                          key={event.id}
                          className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-md"
                        >
                          <div className="bg-indigo-50 px-6 py-5">
                            <span className="text-xs font-semibold uppercase tracking-wider text-indigo-600">
                              {event.category}
                            </span>

                            <h3 className="mt-2 text-xl font-bold text-slate-900">
                              {event.name}
                            </h3>
                          </div>

                          <div className="space-y-3 p-6 text-sm text-slate-600">
                            <p>
                              <span className="font-medium text-slate-800">
                                Venue:
                              </span>{" "}
                              {event.venue}
                            </p>

                            <p>
                              <span className="font-medium text-slate-800">
                                Date:
                              </span>{" "}
                              {formatDate(event.event_datetime)}
                            </p>

                            <p>
                              <span className="font-medium text-slate-800">
                                Ticket price:
                              </span>{" "}
                              ₹{Number(event.ticket_price).toFixed(2)}
                            </p>

                            <p>
                              <span className="font-medium text-slate-800">
                                Available seats:
                              </span>{" "}
                              {event.available_seats}
                            </p>

                            <label
                              htmlFor={`quantity-${event.id}`}
                              className="block pt-2 font-medium text-slate-800"
                            >
                              Tickets for {event.name}
                            </label>

                            <input
                              id={`quantity-${event.id}`}
                              type="number"
                              min="1"
                              max={event.available_seats}
                              value={quantities[event.id] ?? 1}
                              disabled={soldOut || eventStarted}
                              onChange={(e) =>
                                updateQuantity(event.id, e.target.value)
                              }
                              className="w-full rounded-lg border border-slate-300 px-3 py-2 outline-none focus:border-indigo-600"
                            />

                            <button
                              type="button"
                              disabled={
                                soldOut ||
                                eventStarted ||
                                invalidQuantity ||
                                bookingEvent === event.id
                              }
                              onClick={() => handleBooking(event)}
                              className="mt-3 w-full rounded-lg bg-indigo-600 px-4 py-3 font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              {soldOut
                                ? "Sold out"
                                : eventStarted
                                  ? "Event started"
                                  : bookingEvent === event.id
                                    ? "Booking..."
                                    : "Book Tickets"}
                            </button>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </section>
            </>
          )}
        </main>
      </div>
    );
  }

  return (
    <main className="grid min-h-screen bg-slate-50 md:grid-cols-2">
      <section className="hidden flex-col justify-between bg-indigo-700 p-12 text-white md:flex">
        <h1 className="text-2xl font-bold tracking-tight">Eventora</h1>

        <div className="max-w-md">
          <p className="text-sm font-semibold uppercase tracking-widest text-indigo-200">
            Discover. Book. Experience.
          </p>

          <h2 className="mt-5 text-5xl font-bold leading-tight">
            Your next great experience starts here.
          </h2>

          <p className="mt-6 text-lg leading-8 text-indigo-100">
            Find exciting events, reserve your seats, and make every
            experience memorable.
          </p>
        </div>

        <p className="text-sm text-indigo-200">
          Eventora · Your events, all in one place.
        </p>
      </section>

      <section className="flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-md">
          <div className="mb-10 md:hidden">
            <h1 className="text-2xl font-bold text-indigo-700">Eventora</h1>
          </div>

          <p className="text-sm font-semibold uppercase tracking-widest text-indigo-600">
            Welcome to Eventora
          </p>

          <h2 className="mt-3 text-3xl font-bold text-slate-900">
            {page === "login"
              ? "Sign in to your account"
              : "Create your account"}
          </h2>

          <p className="mt-3 text-slate-600">
            {page === "login"
              ? "Enter your details to continue."
              : "Join us and start discovering events."}
          </p>

          {error && (
            <div
              role="alert"
              className="mt-6 rounded-lg bg-red-50 p-3 text-sm text-red-700"
            >
              {error}
            </div>
          )}

          {success && (
            <div
              role="status"
              className="mt-6 rounded-lg bg-green-50 p-3 text-sm text-green-700"
            >
              {success}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-8 space-y-5">
            {page === "register" && (
              <div>
                <label
                  htmlFor="name"
                  className="mb-2 block text-sm font-medium text-slate-700"
                >
                  Full name
                </label>

                <input
                  id="name"
                  name="name"
                  type="text"
                  autoComplete="name"
                  required
                  value={form.name}
                  onChange={handleChange}
                  placeholder="Enter your full name"
                  className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100"
                />
              </div>
            )}

            <div>
              <label
                htmlFor="email"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Email address
              </label>

              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                required
                value={form.email}
                onChange={handleChange}
                placeholder="you@example.com"
                className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100"
              />
            </div>

            <div>
              <label
                htmlFor="password"
                className="mb-2 block text-sm font-medium text-slate-700"
              >
                Password
              </label>


              <input
                id="password"
                name="password"
                type="password"
                autoComplete={
                  page === "login" ? "current-password" : "new-password"
                }
                required
                minLength={8}
                value={form.password}
                onChange={handleChange}
                placeholder="Enter your password"
                className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-lg bg-indigo-600 px-4 py-3 font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading
                ? "Please wait..."
                : page === "login"
                  ? "Sign in"
                  : "Create account"}
            </button>
          </form>

          <p className="mt-8 text-center text-sm text-slate-600">
            {page === "login"
              ? "Don't have an account?"
              : "Already have an account?"}{" "}
            <button
              type="button"
              onClick={() => {
                setPage(page === "login" ? "register" : "login");
                setError("");
                setSuccess("");
              }}
              className="font-semibold text-indigo-600 hover:text-indigo-800"
            >
              {page === "login" ? "Create account" : "Sign in"}
            </button>
          </p>
        </div>
      </section>
    </main>
  );
}


