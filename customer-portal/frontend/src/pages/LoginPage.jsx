import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { UtensilsCrossed, ArrowRight } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { getErrorMessage } from "../api/client";

export default function LoginPage() {
  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirectPath = searchParams.get("redirect") || "/";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      const loggedInUser = await login(email, password);
      showToast(`Welcome back, ${loggedInUser.full_name.split(" ")[0]}!`, "success");
      navigate(redirectPath);
    } catch (err) {
      setError(getErrorMessage(err, "Sign in failed. Check your credentials."));
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemoCredentials = () => {
    setEmail("maya@savora.com");
    setPassword("customer123");
  };

  return (
    <div className="min-h-[75vh] flex items-center justify-center px-4 py-12">
      <div className="max-w-md w-full bg-cream-card border border-espresso/10 rounded-[2rem] p-8 shadow-pin space-y-6">
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-full bg-terracotta text-cream-card mx-auto flex items-center justify-center">
            <UtensilsCrossed className="w-5 h-5" />
          </div>
          <h1 className="font-serif text-3xl font-semibold text-espresso">Welcome back</h1>
          <p className="text-sm text-cocoa">
            Sign in to save your cart, manage addresses, and track deliveries.
          </p>
        </div>

        <div className="rounded-2xl bg-peach/50 border border-terracotta/20 p-3.5 text-xs text-espresso flex items-center justify-between gap-2">
          <div>
            <p className="font-semibold">Demo Customer Account</p>
            <p className="text-cocoa">maya@savora.com / customer123</p>
          </div>
          <button
            type="button"
            onClick={fillDemoCredentials}
            className="px-3 py-1.5 rounded-full bg-cream-card border border-espresso/10 font-semibold text-terracotta-dark hover:bg-peach transition shrink-0"
          >
            Auto-fill
          </button>
        </div>

        {error && (
          <div className="rounded-2xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-cocoa mb-1">Email Address</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full px-4 py-2.5 text-sm rounded-2xl bg-cream border border-espresso/10 focus:outline-none focus:ring-2 focus:ring-terracotta/30"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-cocoa mb-1">Password</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full px-4 py-2.5 text-sm rounded-2xl bg-cream border border-espresso/10 focus:outline-none focus:ring-2 focus:ring-terracotta/30"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-full bg-terracotta hover:bg-terracotta-dark text-cream-card text-sm font-semibold transition shadow-md"
          >
            {submitting ? "Signing in..." : "Sign In"}
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <p className="text-center text-sm text-cocoa">
          New to Savora?{" "}
          <Link
            to={`/register${redirectPath !== "/" ? `?redirect=${encodeURIComponent(redirectPath)}` : ""}`}
            className="font-semibold text-terracotta hover:underline"
          >
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}
