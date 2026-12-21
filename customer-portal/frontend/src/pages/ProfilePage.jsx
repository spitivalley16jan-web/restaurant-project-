import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { User, MapPin, KeyRound, LogOut, Plus, Trash2, Star } from "lucide-react";
import api, { getErrorMessage } from "../api/client";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import LoadingSpinner from "../components/LoadingSpinner";

export default function ProfilePage() {
  const { user, isAuthenticated, authLoading, logout, updateUserState } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);

  const [addresses, setAddresses] = useState([]);
  const [loadingAddresses, setLoadingAddresses] = useState(true);
  const [showAddForm, setShowAddForm] = useState(false);
  const [addressForm, setAddressForm] = useState({
    label: "Home",
    recipient_name: "",
    phone: "",
    street_address: "",
    city: "Downtown",
    postal_code: "",
    delivery_instructions: "",
    is_default: false,
  });

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [changingPassword, setChangingPassword] = useState(false);

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      navigate("/login?redirect=/profile");
    }
  }, [authLoading, isAuthenticated, navigate]);

  useEffect(() => {
    if (user) {
      setFullName(user.full_name || "");
      setPhone(user.phone || "");
      setAddressForm((prev) => ({
        ...prev,
        recipient_name: prev.recipient_name || user.full_name || "",
        phone: prev.phone || user.phone || "",
      }));
    }
  }, [user]);

  const fetchAddresses = async () => {
    setLoadingAddresses(true);
    try {
      const res = await api.get("/api/addresses");
      setAddresses(res.data);
    } catch (err) {
      showToast(getErrorMessage(err, "Could not load addresses."), "error");
    } finally {
      setLoadingAddresses(false);
    }
  };

  useEffect(() => {
    if (isAuthenticated) {
      fetchAddresses();
    }
  }, [isAuthenticated]);

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await api.put("/api/users/me", { full_name: fullName, phone });
      updateUserState(res.data);
      showToast("Profile updated successfully", "success");
    } catch (err) {
      showToast(getErrorMessage(err, "Failed to update profile."), "error");
    } finally {
      setSavingProfile(false);
    }
  };

  const handleAddAddress = async (e) => {
    e.preventDefault();
    try {
      const res = await api.post("/api/addresses", addressForm);
      setAddresses((prev) => [res.data, ...prev.map((a) => (res.data.is_default ? { ...a, is_default: false } : a))]);
      setShowAddForm(false);
      setAddressForm({
        label: "Home",
        recipient_name: user?.full_name || "",
        phone: user?.phone || "",
        street_address: "",
        city: "Downtown",
        postal_code: "",
        delivery_instructions: "",
        is_default: false,
      });
      showToast("Address saved", "success");
    } catch (err) {
      showToast(getErrorMessage(err, "Could not add address."), "error");
    }
  };

  const handleSetDefaultAddress = async (addr) => {
    try {
      await api.put(`/api/addresses/${addr.id}`, {
        label: addr.label,
        recipient_name: addr.recipient_name,
        phone: addr.phone,
        street_address: addr.street_address,
        city: addr.city,
        postal_code: addr.postal_code,
        delivery_instructions: addr.delivery_instructions || "",
        is_default: true,
      });
      await fetchAddresses();
      showToast(`${addr.label} set as default address`, "success");
    } catch (err) {
      showToast(getErrorMessage(err, "Could not update default address."), "error");
    }
  };

  const handleDeleteAddress = async (id) => {
    try {
      await api.delete(`/api/addresses/${id}`);
      await fetchAddresses();
      showToast("Address deleted", "info");
    } catch (err) {
      showToast(getErrorMessage(err, "Could not delete address."), "error");
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setChangingPassword(true);
    try {
      const res = await api.put("/api/users/me/password", {
        current_password: currentPassword,
        new_password: newPassword,
      });
      setCurrentPassword("");
      setNewPassword("");
      showToast(res.data.message || "Password updated", "success");
    } catch (err) {
      showToast(getErrorMessage(err, "Could not change password."), "error");
    } finally {
      setChangingPassword(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    showToast("Logged out successfully", "info");
    navigate("/");
  };

  if (authLoading || !user) return <LoadingSpinner label="Loading your profile..." />;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-terracotta">Account</p>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-espresso mt-1">
            {user.full_name}
          </h1>
          <p className="text-sm text-cocoa">{user.email}</p>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-espresso hover:bg-cocoa text-cream-card text-sm font-semibold transition self-start sm:self-auto"
        >
          <LogOut className="w-4 h-4" /> Log Out
        </button>
      </div>

      <div className="grid lg:grid-cols-12 gap-6 items-start">
        {/* Personal Info + Change Password */}
        <div className="lg:col-span-5 space-y-6">
          <form
            onSubmit={handleUpdateProfile}
            className="rounded-3xl bg-cream-card border border-espresso/10 p-6 shadow-pin space-y-4"
          >
            <h2 className="font-serif text-xl font-semibold text-espresso flex items-center gap-2">
              <User className="w-5 h-5 text-terracotta" /> Personal Information
            </h2>

            <div>
              <label className="block text-xs font-semibold text-cocoa mb-1">Full Name</label>
              <input
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm rounded-2xl bg-cream border border-espresso/10"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-cocoa mb-1">Email</label>
              <input
                disabled
                value={user.email}
                className="w-full px-3.5 py-2.5 text-sm rounded-2xl bg-cream-dark/60 border border-espresso/10 text-clay"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-cocoa mb-1">Phone Number</label>
              <input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+1 (555) 000-0000"
                className="w-full px-3.5 py-2.5 text-sm rounded-2xl bg-cream border border-espresso/10"
              />
            </div>

            <button
              type="submit"
              disabled={savingProfile}
              className="w-full py-2.5 rounded-full bg-terracotta hover:bg-terracotta-dark text-cream-card text-sm font-semibold transition"
            >
              {savingProfile ? "Saving..." : "Save Changes"}
            </button>
          </form>

          <form
            onSubmit={handleChangePassword}
            className="rounded-3xl bg-cream-card border border-espresso/10 p-6 shadow-pin space-y-4"
          >
            <h2 className="font-serif text-xl font-semibold text-espresso flex items-center gap-2">
              <KeyRound className="w-5 h-5 text-terracotta" /> Change Password
            </h2>

            <div>
              <label className="block text-xs font-semibold text-cocoa mb-1">
                Current Password
              </label>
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
                New Password (min 6 characters)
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
              disabled={changingPassword}
              className="w-full py-2.5 rounded-full bg-espresso hover:bg-cocoa text-cream-card text-sm font-semibold transition"
            >
              {changingPassword ? "Updating..." : "Update Password"}
            </button>
          </form>
        </div>

        {/* Saved Addresses */}
        <div className="lg:col-span-7 rounded-3xl bg-cream-card border border-espresso/10 p-6 shadow-pin space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="font-serif text-2xl font-semibold text-espresso flex items-center gap-2">
              <MapPin className="w-5 h-5 text-terracotta" /> Saved Addresses
            </h2>
            <button
              type="button"
              onClick={() => setShowAddForm((s) => !s)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-peach text-terracotta-dark text-xs font-semibold hover:bg-peach-deep/60 transition"
            >
              <Plus className="w-4 h-4" /> {showAddForm ? "Cancel" : "Add Address"}
            </button>
          </div>

          {showAddForm && (
            <form
              onSubmit={handleAddAddress}
              className="p-4 rounded-2xl bg-cream border border-espresso/10 grid sm:grid-cols-2 gap-3 animate-fade-up"
            >
              <input
                required
                placeholder="Label (Home, Studio, etc.)"
                value={addressForm.label}
                onChange={(e) => setAddressForm({ ...addressForm, label: e.target.value })}
                className="px-3.5 py-2 text-sm rounded-xl bg-cream-card border border-espresso/10"
              />
              <input
                required
                placeholder="Recipient Name"
                value={addressForm.recipient_name}
                onChange={(e) =>
                  setAddressForm({ ...addressForm, recipient_name: e.target.value })
                }
                className="px-3.5 py-2 text-sm rounded-xl bg-cream-card border border-espresso/10"
              />
              <input
                required
                placeholder="Phone"
                value={addressForm.phone}
                onChange={(e) => setAddressForm({ ...addressForm, phone: e.target.value })}
                className="px-3.5 py-2 text-sm rounded-xl bg-cream-card border border-espresso/10"
              />
              <input
                required
                placeholder="City / Area"
                value={addressForm.city}
                onChange={(e) => setAddressForm({ ...addressForm, city: e.target.value })}
                className="px-3.5 py-2 text-sm rounded-xl bg-cream-card border border-espresso/10"
              />
              <input
                required
                placeholder="Street address"
                value={addressForm.street_address}
                onChange={(e) =>
                  setAddressForm({ ...addressForm, street_address: e.target.value })
                }
                className="sm:col-span-2 px-3.5 py-2 text-sm rounded-xl bg-cream-card border border-espresso/10"
              />
              <input
                required
                placeholder="Postal code"
                value={addressForm.postal_code}
                onChange={(e) => setAddressForm({ ...addressForm, postal_code: e.target.value })}
                className="px-3.5 py-2 text-sm rounded-xl bg-cream-card border border-espresso/10"
              />
              <input
                placeholder="Instructions (optional)"
                value={addressForm.delivery_instructions}
                onChange={(e) =>
                  setAddressForm({ ...addressForm, delivery_instructions: e.target.value })
                }
                className="px-3.5 py-2 text-sm rounded-xl bg-cream-card border border-espresso/10"
              />
              <label className="sm:col-span-2 flex items-center gap-2 text-xs text-cocoa">
                <input
                  type="checkbox"
                  checked={addressForm.is_default}
                  onChange={(e) =>
                    setAddressForm({ ...addressForm, is_default: e.target.checked })
                  }
                />
                Set as default delivery address
              </label>
              <div className="sm:col-span-2 flex justify-end">
                <button
                  type="submit"
                  className="px-5 py-2 rounded-full bg-terracotta text-cream-card text-xs font-semibold"
                >
                  Save Address
                </button>
              </div>
            </form>
          )}

          {loadingAddresses ? (
            <LoadingSpinner label="Loading saved addresses..." />
          ) : addresses.length === 0 ? (
            <p className="text-sm text-cocoa py-6 text-center">
              No saved addresses yet. Add one above for faster checkout.
            </p>
          ) : (
            <div className="space-y-3">
              {addresses.map((addr) => (
                <div
                  key={addr.id}
                  className="p-4 rounded-2xl bg-cream border border-espresso/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold uppercase tracking-wider text-terracotta-dark">
                        {addr.label}
                      </span>
                      {addr.is_default && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-peach text-terracotta-dark text-[10px] font-bold">
                          <Star className="w-3 h-3 fill-terracotta text-terracotta" /> Default
                        </span>
                      )}
                    </div>
                    <p className="text-sm font-semibold text-espresso">
                      {addr.recipient_name} · {addr.phone}
                    </p>
                    <p className="text-xs text-cocoa">
                      {addr.street_address}, {addr.city} {addr.postal_code}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {!addr.is_default && (
                      <button
                        type="button"
                        onClick={() => handleSetDefaultAddress(addr)}
                        className="px-3 py-1.5 rounded-full bg-cream-card border border-espresso/10 text-xs font-semibold text-espresso hover:bg-peach/50 transition"
                      >
                        Set Default
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleDeleteAddress(addr.id)}
                      aria-label={`Delete ${addr.label} address`}
                      className="p-2 rounded-full text-clay hover:text-red-600 hover:bg-red-50 transition"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
