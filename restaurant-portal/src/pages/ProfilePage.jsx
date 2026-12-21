import { useEffect, useState } from "react";
import { Save } from "lucide-react";
import api, { getErrorMessage } from "../api/client";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { FormField, inputClass } from "../components/FormField";
import ImageUploadField from "../components/ImageUploadField";
import StatusBadge from "../components/StatusBadge";
import LoadingSpinner from "../components/LoadingSpinner";

export default function ProfilePage() {
  const { updateRestaurantState } = useAuth();
  const { showToast } = useToast();

  const [form, setForm] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api
      .get("/api/restaurant/profile")
      .then((res) => {
        setForm({
          name: res.data.name,
          cuisine_type: res.data.cuisine_type,
          description: res.data.description,
          address: res.data.address,
          city: res.data.city,
          phone: res.data.phone,
          image_url: res.data.image_url,
          banner_url: res.data.banner_url,
          opening_hours: res.data.opening_hours,
          is_open: res.data.is_open,
          approval_status: res.data.approval_status,
        });
      })
      .catch((err) => showToast(getErrorMessage(err, "Failed to load restaurant profile."), "error"))
      .finally(() => setLoading(false));
  }, [showToast]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await api.put("/api/restaurant/profile", {
        name: form.name,
        cuisine_type: form.cuisine_type,
        description: form.description,
        address: form.address,
        city: form.city,
        phone: form.phone,
        image_url: form.image_url,
        banner_url: form.banner_url,
        opening_hours: form.opening_hours,
        is_open: form.is_open,
      });
      updateRestaurantState(res.data);
      showToast("Restaurant profile updated!", "success");
    } catch (err) {
      showToast(getErrorMessage(err, "Could not update restaurant profile."), "error");
    } finally {
      setSaving(false);
    }
  };

  if (loading || !form) return <LoadingSpinner label="Loading restaurant profile..." />;

  return (
    <div className="max-w-4xl space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-terracotta">
            Storefront Identity
          </p>
          <h1 className="font-serif text-3xl font-semibold text-espresso mt-1">
            Restaurant Profile
          </h1>
          <p className="text-sm text-cocoa mt-1">
            Keep your restaurant description, photography, phone, and opening hours up to date.
          </p>
        </div>
        <StatusBadge status={form.approval_status} />
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-white rounded-3xl p-6 sm:p-8 border border-espresso/10 shadow-card space-y-5"
      >
        <div className="grid sm:grid-cols-2 gap-4">
          <FormField label="Restaurant Name">
            <input
              required
              minLength={2}
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className={inputClass}
            />
          </FormField>

          <FormField label="Cuisine Type">
            <input
              required
              value={form.cuisine_type}
              onChange={(e) => setForm({ ...form, cuisine_type: e.target.value })}
              className={inputClass}
            />
          </FormField>

          <FormField label="Phone Number">
            <input
              required
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className={inputClass}
            />
          </FormField>

          <FormField label="City / Neighborhood">
            <input
              required
              value={form.city}
              onChange={(e) => setForm({ ...form, city: e.target.value })}
              className={inputClass}
            />
          </FormField>
        </div>

        <FormField label="Street Address">
          <input
            required
            value={form.address}
            onChange={(e) => setForm({ ...form, address: e.target.value })}
            className={inputClass}
          />
        </FormField>

        <FormField label="Opening Hours">
          <input
            required
            value={form.opening_hours}
            onChange={(e) => setForm({ ...form, opening_hours: e.target.value })}
            placeholder="e.g., Mon-Sun 10:00 AM - 10:30 PM"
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
            className={inputClass}
          />
        </FormField>

        <div className="grid sm:grid-cols-2 gap-5">
          <ImageUploadField
            label="Restaurant Card Image"
            value={form.image_url}
            onChange={(url) => setForm({ ...form, image_url: url })}
          />
          <ImageUploadField
            label="Restaurant Banner Image"
            value={form.banner_url}
            onChange={(url) => setForm({ ...form, banner_url: url })}
          />
        </div>

        <label className="flex items-center gap-2.5 p-4 rounded-2xl bg-cream border border-espresso/10 cursor-pointer">
          <input
            type="checkbox"
            checked={form.is_open}
            onChange={(e) => setForm({ ...form, is_open: e.target.checked })}
          />
          <span className="text-sm font-semibold text-espresso">
            Kitchen is currently open and accepting customer orders
          </span>
        </label>

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-terracotta hover:bg-terracotta-dark text-white text-sm font-semibold transition shadow-sm"
          >
            <Save className="w-4 h-4" />
            {saving ? "Saving Profile..." : "Save Restaurant Profile"}
          </button>
        </div>
      </form>
    </div>
  );
}
