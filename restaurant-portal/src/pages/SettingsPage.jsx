import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { User, KeyRound, LogOut } from "lucide-react";
import api, { getErrorMessage } from "../api/client";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { FormField, inputClass } from "../components/FormField";
import StatusBadge from "../components/StatusBadge";

export default function SettingsPage() {
  const { user, restaurant, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [changing, setChanging] = useState(false);

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setChanging(true);
    try {
      const res = await api.put("/api/restaurant/account/password", {
        current_password: currentPassword,
        new_password: newPassword,
      });
      setCurrentPassword("");
      setNewPassword("");
      showToast(res.data.message || "Password updated.", "success");
    } catch (err) {
      showToast(getErrorMessage(err, "Failed to update password."), "error");
    } finally {
      setChanging(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    showToast("Logged out of Restaurant Partner Portal", "info");
    navigate("/login");
  };

  return (
    <div className="max-w-4xl space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-terracotta">Account</p>
          <h1 className="font-serif text-3xl font-semibold text-espresso mt-1">
            Account Settings
          </h1>
          <p className="text-sm text-cocoa">Manage your partner credentials and session.</p>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-espresso hover:bg-cocoa text-white text-sm font-semibold transition self-start sm:self-auto"
        >
          <LogOut className="w-4 h-4" /> Log Out
        </button>
      </div>

      <div className="grid md:grid-cols-2 gap-6 items-start">
        <div className="bg-white rounded-3xl p-6 border border-espresso/10 shadow-card space-y-4">
          <h2 className="font-serif text-xl font-semibold text-espresso flex items-center gap-2">
            <User className="w-5 h-5 text-terracotta" /> Partner Account Information
          </h2>

          <div className="space-y-3 text-sm">
            <div>
              <p className="text-xs text-clay">Owner Name</p>
              <p className="font-semibold text-espresso">{user?.full_name}</p>
            </div>
            <div>
              <p className="text-xs text-clay">Email</p>
              <p className="font-semibold text-espresso">{user?.email}</p>
            </div>
            <div>
              <p className="text-xs text-clay">Phone</p>
              <p className="font-semibold text-espresso">{user?.phone || "—"}</p>
            </div>
            <div className="pt-2 border-t border-espresso/10 flex items-center justify-between">
              <span className="text-xs text-clay">Restaurant Approval</span>
              {restaurant && <StatusBadge status={restaurant.approval_status} />}
            </div>
          </div>
        </div>

        <form
          onSubmit={handleChangePassword}
          className="bg-white rounded-3xl p-6 border border-espresso/10 shadow-card space-y-4"
        >
          <h2 className="font-serif text-xl font-semibold text-espresso flex items-center gap-2">
            <KeyRound className="w-5 h-5 text-terracotta" /> Change Password
          </h2>

          <FormField label="Current Password">
            <input
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className={inputClass}
            />
          </FormField>

          <FormField label="New Password (min 6 characters)">
            <input
              type="password"
              required
              minLength={6}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className={inputClass}
            />
          </FormField>

          <button
            type="submit"
            disabled={changing}
            className="w-full py-2.5 rounded-full bg-terracotta hover:bg-terracotta-dark text-white text-sm font-semibold transition"
          >
            {changing ? "Updating..." : "Update Password"}
          </button>
        </form>
      </div>
    </div>
  );
}
