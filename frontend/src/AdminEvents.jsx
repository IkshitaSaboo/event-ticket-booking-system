import { useEffect, useState } from "react";
import { apiRequest } from "./lib/api";

export default function AdminEvents() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [additionalSeats, setAdditionalSeats] = useState({});
  const [form, setForm] = useState({
    event_code: "",
    name: "",
    venue: "",
    category: "",
    event_datetime: "",
    ticket_price: "",
    available_seats: "",
  });

  async function loadEvents() {
    setLoading(true);
    setError("");

    try {
      const data = await apiRequest("/api/events");
      setEvents(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message || "Unable to load events");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadEvents();
  }, []);

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  }

  async function handleCreateEvent(event) {
    event.preventDefault();
    setSaving(true);
    setError("");

    try {
      await apiRequest("/api/events", {
        method: "POST",
        body: JSON.stringify({
          ...form,
          ticket_price: Number(form.ticket_price),
          available_seats: Number(form.available_seats),
        }),
      });

      setForm({
        event_code: "",
        name: "",
        venue: "",
        category: "",
        event_datetime: "",
        ticket_price: "",
        available_seats: "",
      });

      setShowForm(false);
      await loadEvents();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(eventId) {
    setError("");

    try {
      await apiRequest(`/api/events/${eventId}`, {
        method: "DELETE",
      });

      await loadEvents();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleAddSeats(eventId) {
    const seats = Number(additionalSeats[eventId]);

    if (!Number.isInteger(seats) || seats < 1) {
      setError("Please enter a valid number of additional seats.");
      return;
    }

    setError("");

    try {
      await apiRequest(`/api/events/${eventId}/add-seats`, {
        method: "POST",
        body: JSON.stringify({ seats }),
      });

      setAdditionalSeats((previous) => ({
        ...previous,
        [eventId]: "",
      }));

      await loadEvents();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <section className="mt-10">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">
            Admin Event Management
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Create, manage, and update your events.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowForm((previous) => !previous)}
          className="rounded-lg bg-indigo-600 px-5 py-3 font-semibold text-white hover:bg-indigo-700"
        >
          Create Event
        </button>
      </div>

      {error && (
        <p role="alert" className="mb-5 rounded-lg bg-red-50 p-4 text-red-700">
          {error}
        </p>
      )}

      {showForm && (
        <form
          onSubmit={handleCreateEvent}
          className="mb-8 grid gap-4 rounded-xl border border-slate-200 bg-white p-6 sm:grid-cols-2"
        >
          <div>
            <label htmlFor="event_code" className="mb-1 block text-sm font-medium">
              Event code
            </label>
            <input
              id="event_code"
              name="event_code"
              value={form.event_code}
              onChange={handleChange}
              required
              className="w-full rounded-lg border border-slate-300 px-3 py-2"
            />
          </div>

          <div>
            <label htmlFor="event_name" className="mb-1 block text-sm font-medium">
              Event name
            </label>
            <input
              id="event_name"
              name="name"
              value={form.name}
              onChange={handleChange}
              required
              className="w-full rounded-lg border border-slate-300 px-3 py-2"
            />
          </div>

          <div>
            <label htmlFor="venue" className="mb-1 block text-sm font-medium">
              Venue
            </label>
            <input
              id="venue"
              name="venue"
              value={form.venue}
              onChange={handleChange}
              required
              className="w-full rounded-lg border border-slate-300 px-3 py-2"
            />
          </div>

          <div>
            <label htmlFor="category" className="mb-1 block text-sm font-medium">
              Category
            </label>
            <input
              id="category"
              name="category"
              value={form.category}
              onChange={handleChange}
              required
              className="w-full rounded-lg border border-slate-300 px-3 py-2"
            />
          </div>

          <div>
            <label htmlFor="event_datetime" className="mb-1 block text-sm font-medium">
              Event date and time
            </label>
            <input
              id="event_datetime"
              name="event_datetime"
              type="datetime-local"
              value={form.event_datetime}
              onChange={handleChange}
              required
              className="w-full rounded-lg border border-slate-300 px-3 py-2"
            />
          </div>

          <div>
            <label htmlFor="ticket_price" className="mb-1 block text-sm font-medium">
              Ticket price
            </label>
            <input
              id="ticket_price"
              name="ticket_price"
              type="number"
              min="0"
              step="0.01"
              value={form.ticket_price}
              onChange={handleChange}
              required
              className="w-full rounded-lg border border-slate-300 px-3 py-2"
            />
          </div>

          <div>
            <label htmlFor="available_seats" className="mb-1 block text-sm font-medium">
              Available seats
            </label>
            <input
              id="available_seats"
              name="available_seats"
              type="number"
              min="0"
              value={form.available_seats}
              onChange={handleChange}
              required
              className="w-full rounded-lg border border-slate-300 px-3 py-2"
            />
          </div>

          <div className="flex items-end gap-3">
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-indigo-600 px-5 py-2 font-semibold text-white disabled:opacity-50"
            >
              {saving ? "Saving..." : "Save Event"}
            </button>

            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="rounded-lg border border-slate-300 px-5 py-2"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {loading ? (
        <p className="py-6 text-slate-600">Loading events...</p>
      ) : events.length === 0 ? (
        <p className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-slate-600">
          No events available.
        </p>
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {events.map((event) => (
            <article
              key={event.id}
              className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
            >
              <div className="mb-4">
                <p className="text-xs font-semibold uppercase text-indigo-600">
                  {event.category}
                </p>
                <h3 className="mt-1 text-xl font-bold text-slate-900">
                  {event.name}
                </h3>
                <p className="mt-2 text-sm text-slate-600">
                  {event.venue}
                </p>
                <p className="mt-1 text-sm text-slate-600">
                  Event code: {event.event_code}
                </p>
                <p className="mt-1 text-sm text-slate-600">
                  Available seats: {event.available_seats}
                </p>
                <p className="mt-1 text-sm text-slate-600">
                  Ticket price: ₹{Number(event.ticket_price).toFixed(2)}
                </p>
              </div>

              <div className="flex flex-wrap gap-3">
                <input
                  type="number"
                  min="1"
                  aria-label={`Additional seats for ${event.name}`}
                  placeholder="Additional seats"
                  value={additionalSeats[event.id] ?? ""}
                  onChange={(e) =>
                    setAdditionalSeats((previous) => ({
                      ...previous,
                      [event.id]: e.target.value,
                    }))
                  }
                  className="min-w-0 flex-1 rounded-lg border border-slate-300 px-3 py-2"
                />

                <button
                  type="button"
                  onClick={() => handleAddSeats(event.id)}
                  className="rounded-lg bg-indigo-600 px-4 py-2 font-medium text-white hover:bg-indigo-700"
                >
                  Add Seats
                </button>

                <button
                  type="button"
                  onClick={() => handleDelete(event.id)}
                  className="rounded-lg border border-red-300 px-4 py-2 font-medium text-red-600 hover:bg-red-50"
                >
                  Delete
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}