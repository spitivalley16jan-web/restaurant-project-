import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ChefHat, ArrowRight } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { getErrorMessage } from "../api/client";
import { FormField, inputClass } from "../components/FormField";

export default function RegisterPage() {
  const { register, isAuthenticated } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    owner_name: "",
    restaurant_name: "",
    email: "",
    phone: "",
    password: "",
    address: "",
    city: "Downtown",
    cuisine_type: "Artisan Kitchen",
    description: "",
    image_url:
      "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=900&q=80",
    opening_hours: "10:00 AM - 10:30 PM Daily",
    license_number: "",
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
        "Registration submitted! Your restaurant is awaiting admin approval.",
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
      <div className="max-w-2xl w-full bg-white rounded-[2rem] border border-espresso/10 shadow-card p-6 sm:p-10 space-y-6">
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-terracotta text-white mx-auto flex items-center justify-center">
            <ChefHat className="w-5 h-5" />
          </div>
          <h1 className="font-serif text-3xl font-semibold text-espresso">
            Partner Your Restaurant with Savora
          </h1>
          <p className="text-sm text-cocoa max-w-md mx-auto">
            Submit your kitchen details for administrator review. Approved restaurants appear
            automatically on the Customer Portal.
          </p>
        </div>

        {error && (
          <div className="rounded-2xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <FormField label="Owner Name">
              <input
                required
                minLength={2}
                value={form.owner_name}
                onChange={(e) => setForm({ ...form, owner_name: e.target.value })}
                placeholder="Marco Bellini"
                className={inputClass}
              />
            </FormField>

            <FormField label="Restaurant Name">
              <input
                required
                minLength={2}
                value={form.restaurant_name}
                onChange={(e) => setForm({ ...form, restaurant_name: e.target.value })}
                placeholder="Trattoria Terracotta"
                className={inputClass}
              />
            </FormField>

            <FormField label="Email Address">
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="owner@restaurant.com"
                className={inputClass}
              />
            </FormField>

            <FormField label="Phone Number">
              <input
                required
                minLength={5}
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="+1 (555) 234-5678"
                className={inputClass}
              />
            </FormField>

            <FormField label="Neighborhood / City">
              <input
                required
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
                placeholder="Downtown"
                className={inputClass}
              />
            </FormField>

            <FormField label="Cuisine Type">
              <input
                required
                value={form.cuisine_type}
                onChange={(e) => setForm({ ...form, cuisine_type: e.target.value })}
                placeholder="Wood-Fired Italian"
                className={inputClass}
              />
            </FormField>
          </div>

          <FormField label="Full Street Address">
            <input
              required
              minLength={4}
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              placeholder="142 Mercer St, Downtown"
              className={inputClass}
            />
          </FormField>

          <FormField label="Restaurant Description">
            <textarea
              required
              minLength={10}
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Describe your signature dishes, ingredients, and culinary style..."
              className={inputClass}
            />
          </FormField>

          <div className="grid sm:grid-cols-2 gap-4">
            <FormField label="Restaurant Cover Image URL">
              <input
                required
                value={form.image_url}
                onChange={(e) => setForm({ ...form, image_url: e.target.value })}
                className={inputClass}
              />
            </FormField>

            <FormField label="Account Password (min 6 chars)">
              <input
                type="password"
                required
                minLength={6}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="••••••••"
                className={inputClass}
              />
            </FormField>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-full bg-terracotta hover:bg-terracotta-dark text-white text-sm font-semibold transition shadow-md"
          >
            {submitting ? "Submitting Registration..." : "Submit Registration"}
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
