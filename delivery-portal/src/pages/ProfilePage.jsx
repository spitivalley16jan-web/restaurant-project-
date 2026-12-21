import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { User, Bike, KeyRound, LogOut, Save } from "lucide-react";
import api, { getErrorMessage } from "../api/client";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import StatusBadge from "../components/StatusBadge";
import LoadingSpinner from "../components/LoadingSpinner";

const VEHICLE_TYPES = ["E-Bike", "Scooter", "Motorcycle", "Car", "Bicycle"];

export default function ProfilePage() {
  const { partner, logout, updatePartnerState } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [changingPw, setChangingPw] = useState(false);

  useEffect(() => {
    api
      .get("/api/delivery/profile")
      .then((res) => {
        updatePartnerState(res.data);
        setForm({
          full_name: res.data.full_name,
          phone: res.data.phone,
          address: res.data.address,
          city: res.data.city,
          vehicle_type: res.data.vehicle_type,
          vehicle_number: res.data.vehicle_number,
        });
      })
      .catch((err) => showToast(getErrorMessage(err, "Could not load profile."), "error"));
  }, [showToast, updatePartnerState]);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await api.put("/api/delivery/profile", form);
      updatePartnerState(res.data);
      showToast("Profile and vehicle details updated!", "success");
    } catch (err) {
      showToast(getErrorMessage(err, "Failed to update profile."), "error");
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setChangingPw(true);
    try {
      const res = await api.put("/api/delivery/profile/password", {
        current_password: currentPassword,
        new_password: newPassword,
      });
      setCurrentPassword("");
      setNewPassword("");
      showToast(res.data.message || "Password updated!", "success");
    } catch (err) {
      showToast(getErrorMessage(err, "Could not change password."), "error");
    } finally {
      setChangingPw(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    showToast("Logged out of Delivery Partner Portal", "info");
    navigate("/login");
  };

  if (!form) return <LoadingSpinner label="Loading your profile..." />;

  return (
    <div className="max-w-5xl space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-terracotta">Account</p>
          <h1 className="font-serif text-3xl font-semibold text-espresso mt-1">
            {partner?.full_name}
          </h1>
          <div className="flex flex-wrap items-center gap-2 mt-1">
            <span className="text-sm text-cocoa">{partner?.email}</span>
            {partner && <StatusBadge status={partner.approval_status} />}
          </div>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-espresso hover:bg-cocoa text-white text-sm font-semibold transition self-start sm:self-auto"
        >
          <LogOut className="w-4 h-4" /> Log Out
        </button>
      </div>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        <form
          onSubmit={handleSaveProfile}
          className="lg:col-span-7 bg-white rounded-3xl p-6 border border-espresso/10 shadow-card space-y-4"
        >
          <h2 className="font-serif text-xl font-semibold text-espresso flex items-center gap-2">
            <User className="w-5 h-5 text-terracotta" /> Personal &amp; Vehicle Details
          </h2>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-cocoa mb-1">Full Name</label>
              <input
                required
                value={form.full_name}
                onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                className="w-full px-3.5 py-2.5 text-sm rounded-2xl bg-cream border border-espresso/10"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-cocoa mb-1">Phone Number</label>
              <input
                required
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                className="w-full px-3.5 py-2.5 text-sm rounded-2xl bg-cream border border-espresso/10"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-cocoa mb-1">Address</label>
              <input
                required
                value={form.address}
                onChange={(e) => setForm({ ...form, address: e.target.value })}
                className="w-full px-3.5 py-2.5 text-sm rounded-2xl bg-cream border border-espresso/10"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-cocoa mb-1">City / Zone</label>
              <input
                required
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
                className="w-full px-3.5 py-2.5 text-sm rounded-2xl bg-cream border border-espresso/10"
              />
            </div>
          </div>

          <div className="pt-2 border-t border-espresso/10 grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-cocoa mb-1 flex items-center gap-1">
                <Bike className="w-3.5 h-3.5 text-terracotta" /> Vehicle Type
              </label>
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
                value={form.vehicle_number}
                onChange={(e) => setForm({ ...form, vehicle_number: e.target.value })}
                className="w-full px-3.5 py-2.5 text-sm rounded-2xl bg-cream border border-espresso/10"
              />
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-terracotta hover:bg-terracotta-dark text-white text-sm font-semibold transition"
            >
              <Save className="w-4 h-4" />
              {saving ? "Saving..." : "Update Profile"}
            </button>
          </div>
        </form>

        <form
          onSubmit={handleChangePassword}
          className="lg:col-span-5 bg-white rounded-3xl p-6 border border-espresso/10 shadow-card space-y-4"
        >
          <h2 className="font-serif text-xl font-semibold text-espresso flex items-center gap-2">
            <KeyRound className="w-5 h-5 text-terracotta" /> Change Password
          </h2>

          <div>
            <label className="block text-xs font-semibold text-cocoa mb-1">Current Password</label>
            <input
              type="password"
              required
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm rounded-2xl bg-cream border border-espresso/10"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-cocoa mb-1">
              New Password (min 6 chars)
            </label>
            <input
              type="password"
              required
              minLength={6}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm rounded-2xl bg-cream border border-espresso/10"
            />
          </div>

          <button
            type="submit"
            disabled={changingPw}
            className="w-full py-2.5 rounded-full bg-espresso hover:bg-cocoa text-white text-sm font-semibold transition"
          >
            {changingPw ? "Updating..." : "Update Password"}
          </button>
        </form>
      </div>
    </div>
  );
}
