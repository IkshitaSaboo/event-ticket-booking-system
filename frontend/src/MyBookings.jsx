import { useEffect, useState } from "react";
import { apiRequest } from "./lib/api";

export default function MyBookings() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [cancellingId, setCancellingId] = useState(null);

  useEffect(() => {
    let active = true;

    async function loadBookings() {
      try {
        setLoading(true);
        setError("");

        const data = await apiRequest("/api/bookings/me");

        if (active) {
          setBookings(Array.isArray(data) ? data : []);
        }
      } catch (err) {
        if (active) setError(err.message);
      } finally {
        if (active) setLoading(false);
      }
    }

    loadBookings();

    return () => {
      active = false;
    };
  }, []);

  async function handleCancel(bookingId) {
    try {
      setCancellingId(bookingId);
      setError("");

      const updatedBooking = await apiRequest(
        `/api/bookings/${bookingId}/cancel`,
        { method: "POST" }
      );

      setBookings((previous) =>
        previous.map((booking) =>
          booking.id === bookingId
            ? { ...booking, ...updatedBooking, status: "cancelled" }
            : booking
        )
      );
    } catch (err) {
      setError(err.message);
    } finally {
      setCancellingId(null);
    }
  }

  if (loading) {
    return <p className="p-6 text-center">Loading bookings...</p>;
  }

  return (
    <section className="mx-auto max-w-5xl p-6">
      <h2 className="mb-6 text-2xl font-bold">My Bookings</h2>

      {error && (
        <p role="alert" className="mb-4 rounded-lg bg-red-100 p-3 text-red-700">
          {error}
        </p>
      )}

      {bookings.length === 0 ? (
        <p className="rounded-lg bg-gray-100 p-6 text-center text-gray-600">
          No bookings found.
        </p>
      ) : (
        <div className="grid gap-4">
          {bookings.map((booking) => (
            <article
              key={booking.id}
              className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="font-semibold">
                  Booking ID: <span>{booking.id}</span>
                </h3>

                <span
                  className={`rounded-full px-3 py-1 text-sm font-medium ${
                    booking.status === "confirmed"
                      ? "bg-green-100 text-green-700"
                      : "bg-gray-200 text-gray-700"
                  }`}
                >
                  {booking.status === "confirmed"
                    ? "Confirmed"
                    : "Cancelled"}
                </span>
              </div>

              <div className="mt-4 space-y-2 text-gray-600">
  <p className="text-lg font-semibold text-gray-900">
    Event: {booking.event?.name || "Event details unavailable"}
  </p>

  <p>Venue: {booking.event?.venue || "N/A"}</p>

  <p>
    Event date:{" "}
    {booking.event?.event_datetime
      ? new Date(booking.event.event_datetime).toLocaleString()
      : "N/A"}
  </p>

  <p>Tickets: {booking.tickets}</p>

  <p>
    Price per ticket: ₹{booking.unit_price_at_booking}
  </p>

  <p>Total price: ₹{booking.total_price}</p>

  <p>
    Booked on:{" "}
    {new Date(booking.booked_at).toLocaleString()}
  </p>
</div>

              {booking.status === "confirmed" && (
                <button
                  type="button"
                  onClick={() => handleCancel(booking.id)}
                  disabled={cancellingId === booking.id}
                  className="mt-4 rounded-lg bg-red-600 px-4 py-2 font-medium text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {cancellingId === booking.id
                    ? "Cancelling..."
                    : "Cancel Booking"}
                </button>
              )}
            </article>
          ))}
        </div>
      )}
    </section>
  );
}