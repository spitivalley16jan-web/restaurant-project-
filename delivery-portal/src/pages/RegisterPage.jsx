import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Bike, ArrowRight } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { getErrorMessage } from "../api/client";

const VEHICLE_TYPES = ["E-Bike", "Scooter", "Motorcycle", "Car", "Bicycle"];

export default function RegisterPage() {
  const { register, isAuthenticated } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    full_name: "",
    email: "",
    phone: "",
    password: "",
    address: "",
    city: "Downtown",
    vehicle_type: "Scooter",
    vehicle_number: "",
  });

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (isAuthenticated) {
      navigate("/", { replace: true });
    }
  }, [isAuthenticated, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      await register(form);
      showToast(
        "Registration submitted! Your profile is awaiting admin approval.",
        "success",
        5000
      );
      navigate("/", { replace: true });
    } catch (err) {
      setError(getErrorMessage(err, "Registration failed. Please check your details."));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-cream flex items-center justify-center px-4 py-10">
      <div className="max-w-xl w-full bg-white rounded-[2rem] border border-espresso/10 shadow-card p-6 sm:p-10 space-y-6">
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-terracotta text-white mx-auto flex items-center justify-center">
            <Bike className="w-5 h-5" />
          </div>
          <h1 className="font-serif text-3xl font-semibold text-espresso">
            Become a Savora Delivery Partner
          </h1>
          <p className="text-sm text-cocoa">
            Submit your personal and vehicle details. An administrator will approve your account
            before you start delivering.
          </p>
        </div>

        {error && (
          <div className="rounded-2xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-cocoa mb-1">Full Name</label>
              <input
                required
                minLength={2}
                value={form.full_name}
                onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                placeholder="Jordan Blake"
                className="w-full px-3.5 py-2.5 text-sm rounded-2xl bg-cream border border-espresso/10"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-cocoa mb-1">Email</label>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="jordan@example.com"
                className="w-full px-3.5 py-2.5 text-sm rounded-2xl bg-cream border border-espresso/10"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-cocoa mb-1">Phone Number</label>
              <input
                required
                minLength={5}
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="+1 (555) 202-4040"
                className="w-full px-3.5 py-2.5 text-sm rounded-2xl bg-cream border border-espresso/10"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-cocoa mb-1">
                Password (min 6 chars)
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="••••••••"
                className="w-full px-3.5 py-2.5 text-sm rounded-2xl bg-cream border border-espresso/10"
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-cocoa mb-1">Home Address</label>
              <input
                required
                minLength={4}
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                placeholder="140 Oak St, Apt 2"
                className="w-full px-3.5 py-2.5 text-sm rounded-2xl bg-cream border border-espresso/10"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-cocoa mb-1">City / Zone</label>
              <input
                required
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
                placeholder="Downtown"
                className="w-full px-3.5 py-2.5 text-sm rounded-2xl bg-cream border border-espresso/10"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-cocoa mb-1">Vehicle Type</label>
              <select
                value={form.vehicle_type}
                onChange={(e) => setForm({ ...form, vehicle_type: e.target.value })}
                className="w-full px-3.5 py-2.5 text-sm rounded-2xl bg-cream border border-espresso/10"
              >
                {VEHICLE_TYPES.map((vt) => (
                  <option key={vt} value={vt}>
                    {vt}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-cocoa mb-1">
                Vehicle Registration Number
              </label>
              <input
                required
                minLength={2}
                value={form.vehicle_number}
                onChange={(e) => setForm({ ...form, vehicle_number: e.target.value })}
                placeholder="SC-5592"
                className="w-full px-3.5 py-2.5 text-sm rounded-2xl bg-cream border border-espresso/10"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-full bg-terracotta hover:bg-terracotta-dark text-white text-sm font-semibold transition shadow-md"
          >
            {submitting ? "Submitting..." : "Submit Partner Registration"}
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <p className="text-center text-sm text-cocoa">
          Already registered?{" "}
          <Link to="/login" className="font-semibold text-terracotta hover:underline">
            Sign in here
          </Link>
        </p>
      </div>
    </div>
  );
}
