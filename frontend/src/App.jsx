import { useEffect, useState } from "react";
import { apiRequest } from "./lib/api";

export default function App() {
  const [page, setPage] = useState("login");
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(false);
  const [checkingAuth, setCheckingAuth] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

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
      .catch(() => {
        localStorage.removeItem("access_token");
      })
      .finally(() => setCheckingAuth(false));
  }, []);

  function handleChange(event) {
    setForm({ ...form, [event.target.name]: event.target.value });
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
        setForm({ name: "", email: form.email, password: "" });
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
      }
    } catch (err) {
      localStorage.removeItem("access_token");
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  function handleLogout() {
    localStorage.removeItem("access_token");
    setUser(null);
    setForm({ name: "", email: "", password: "" });
    setPage("login");
    setSuccess("");
    setError("");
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
        <header className="flex items-center justify-between border-b bg-white px-6 py-5">
          <h1 className="text-xl font-bold text-indigo-700">
            Eventora
          </h1>
          <button
            onClick={handleLogout}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium hover:bg-slate-100"
          >
            Log out
          </button>
        </header>

        <main className="mx-auto max-w-5xl px-6 py-16">
          <p className="text-sm font-semibold uppercase tracking-wider text-indigo-600">
            Welcome back
          </p>
          <h2 className="mt-3 text-3xl font-bold text-slate-900">
            Hello, {user.name}!
          </h2>
          <p className="mt-2 text-slate-600">
            You are successfully logged in.
          </p>

          <div className="mt-8 rounded-2xl border bg-white p-6 shadow-sm">
            <p className="text-sm text-slate-500">Your account</p>
            <p className="mt-2 font-medium text-slate-900">{user.email}</p>
          </div>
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
            {page === "login" ? "Sign in to your account" : "Create your account"}
          </h2>

          <p className="mt-3 text-slate-600">
            {page === "login"
              ? "Enter your details to continue."
              : "Join us and start discovering events."}
          </p>

          {error && (
            <div role="alert" className="mt-6 rounded-lg bg-red-50 p-3 text-sm text-red-700">
              {error}
            </div>
          )}

          {success && (
            <div role="status" className="mt-6 rounded-lg bg-green-50 p-3 text-sm text-green-700">
              {success}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-8 space-y-5">
            {page === "register" && (
              <div>
                <label htmlFor="name" className="mb-2 block text-sm font-medium text-slate-700">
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
                  className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 outline-none transition focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100"
                />
              </div>
            )}

            <div>
              <label htmlFor="email" className="mb-2 block text-sm font-medium text-slate-700">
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
                className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 outline-none transition focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100"
              />
            </div>

            <div>
              <label htmlFor="password" className="mb-2 block text-sm font-medium text-slate-700">
                Password
              </label>
              <input
                id="password"
                name="password"
                type="password"
                autoComplete={page === "login" ? "current-password" : "new-password"}
                required
                minLength={8}
                value={form.password}
                onChange={handleChange}
                placeholder="Enter your password"
                className="w-full rounded-lg border border-slate-300 bg-white px-4 py-3 outline-none transition focus:border-indigo-600 focus:ring-2 focus:ring-indigo-100"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-lg bg-indigo-600 px-4 py-3 font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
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