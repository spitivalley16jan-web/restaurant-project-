import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ShieldCheck, ArrowRight, UtensilsCrossed } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { getErrorMessage } from "../api/client";

export default function LoginPage() {
  const { login, isAuthenticated } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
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
      const user = await login(email, password);
      showToast(`Welcome back, ${user.full_name}`, "success");
      navigate("/", { replace: true });
    } catch (err) {
      setError(getErrorMessage(err, "Invalid administrator credentials."));
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemoAdmin = () => {
    setEmail("admin@savora.com");
    setPassword("admin123");
  };

  return (
    <div className="min-h-screen bg-cream flex items-center justify-center px-4 py-12">
      <div className="max-w-md w-full bg-white rounded-[2rem] border border-espresso/10 shadow-card p-8 space-y-6">
        <div className="text-center space-y-2">
          <div className="w-14 h-14 rounded-2xl bg-terracotta text-white mx-auto flex items-center justify-center shadow-sm">
            <UtensilsCrossed className="w-6 h-6" />
          </div>
          <p className="text-xs font-bold uppercase tracking-widest text-terracotta pt-1">
            Savora Marketplace
          </p>
          <h1 className="font-serif text-3xl font-semibold text-espresso">Admin Console</h1>
          <p className="text-sm text-cocoa">
            Sign in with an administrator account to manage kitchens, orders, and partners.
          </p>
        </div>

        <div className="rounded-2xl bg-peach/55 border border-terracotta/20 p-3.5 text-xs text-espresso flex items-center justify-between gap-2">
          <div>
            <p className="font-semibold flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-terracotta" /> Demo Admin Credentials
            </p>
            <p className="text-cocoa mt-0.5">admin@savora.com / admin123</p>
          </div>
          <button
            type="button"
            onClick={fillDemoAdmin}
            className="px-3 py-1.5 rounded-full bg-white border border-espresso/10 font-semibold text-terracotta-dark hover:bg-peach transition shrink-0"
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
            <label className="block text-xs font-semibold text-cocoa mb-1">Admin Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@savora.com"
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
            className="w-full inline-flex items-center justify-center gap-2 py-3 rounded-full bg-terracotta hover:bg-terracotta-dark text-white text-sm font-semibold transition shadow-md"
          >
            {submitting ? "Verifying..." : "Sign In to Admin Portal"}
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
}
