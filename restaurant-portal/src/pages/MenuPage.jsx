import { useEffect, useState } from "react";
import { Plus, Pencil, Trash2, Leaf, Clock, Power } from "lucide-react";
import api, { getErrorMessage } from "../api/client";
import { useToast } from "../context/ToastContext";
import Modal from "../components/Modal";
import ConfirmDialog from "../components/ConfirmDialog";
import StatusBadge from "../components/StatusBadge";
import { FormField, inputClass } from "../components/FormField";
import ImageUploadField from "../components/ImageUploadField";
import LoadingSpinner from "../components/LoadingSpinner";

const EMPTY_DISH = {
  name: "",
  description: "",
  category_id: "",
  price: "",
  image_url:
    "https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?auto=format&fit=crop&w=800&q=80",
  prep_time_min: 15,
  is_vegetarian: false,
  is_available: true,
};

export default function MenuPage() {
  const { showToast } = useToast();
  const [items, setItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [form, setForm] = useState(EMPTY_DISH);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let active = true;
    const loadMenuAndCategories = async () => {
      setLoading(true);
      setError("");
      try {
        const [menuRes, catRes] = await Promise.all([
          api.get("/api/restaurant/menu"),
          api.get("/api/restaurant/categories"),
        ]);
        if (!active) return;
        setItems(menuRes.data);
        setCategories(catRes.data);
      } catch (err) {
        if (active) setError(getErrorMessage(err, "Failed to load food menu."));
      } finally {
        if (active) setLoading(false);
      }
    };
    loadMenuAndCategories();
    return () => {
      active = false;
    };
  }, []);

  const openAddModal = () => {
    setEditingItem(null);
    setForm({
      ...EMPTY_DISH,
      category_id: categories[0]?.id || "",
    });
    setModalOpen(true);
  };

  const openEditModal = (item) => {
    setEditingItem(item);
    setForm({
      name: item.name,
      description: item.description,
      category_id: item.category_id || categories[0]?.id || "",
      price: String(Number(item.price).toFixed(2)),
      image_url: item.image_url,
      prep_time_min: item.prep_time_min,
      is_vegetarian: item.is_vegetarian,
      is_available: item.is_available,
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...form,
        category_id: Number(form.category_id),
        price: Number(form.price),
        prep_time_min: Number(form.prep_time_min),
      };

      if (editingItem) {
        const res = await api.put(`/api/restaurant/menu/${editingItem.id}`, payload);
        setItems((prev) => prev.map((i) => (i.id === editingItem.id ? res.data : i)));
        showToast(`Updated '${res.data.name}'.`, "success");
      } else {
        const res = await api.post("/api/restaurant/menu", payload);
        setItems((prev) => [res.data, ...prev]);
        showToast(`Added '${res.data.name}' to your menu!`, "success");
      }
      setModalOpen(false);
    } catch (err) {
      showToast(getErrorMessage(err, "Could not save food item."), "error");
    } finally {
      setSaving(false);
    }
  };

  const handleToggleAvailability = async (item) => {
    try {
      const res = await api.patch(`/api/restaurant/menu/${item.id}/availability`, {
        is_available: !item.is_available,
      });
      setItems((prev) => prev.map((i) => (i.id === item.id ? res.data : i)));
      showToast(
        `${item.name} marked ${res.data.is_available ? "available" : "unavailable"}.`,
        "info"
      );
    } catch (err) {
      showToast(getErrorMessage(err, "Failed to toggle availability."), "error");
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/api/restaurant/menu/${deleteTarget.id}`);
      setItems((prev) => prev.filter((i) => i.id !== deleteTarget.id));
      showToast(`Removed '${deleteTarget.name}' from menu.`, "info");
      setDeleteTarget(null);
    } catch (err) {
      showToast(getErrorMessage(err, "Could not remove dish."), "error");
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-terracotta">
            Culinary Catalog
          </p>
          <h1 className="font-serif text-3xl font-semibold text-espresso mt-1">
            Food Menu Management
          </h1>
          <p className="text-sm text-cocoa mt-1">
            Add appetizing dishes, upload photography, adjust pricing, and toggle availability.
          </p>
        </div>

        <button
          type="button"
          onClick={openAddModal}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-terracotta hover:bg-terracotta-dark text-white text-sm font-semibold shadow-sm transition self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" /> Add Food Item
        </button>
      </div>

      {error && (
        <div className="rounded-2xl bg-red-50 border border-red-200 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <LoadingSpinner label="Loading your food menu..." />
      ) : items.length === 0 ? (
        <div className="bg-white rounded-3xl border border-espresso/10 p-12 text-center space-y-3">
          <h2 className="font-serif text-2xl text-espresso">Your menu is empty</h2>
          <p className="text-sm text-cocoa">
            Add your first dish with a photo and price to get ready for customers.
          </p>
          <button
            type="button"
            onClick={openAddModal}
            className="px-5 py-2.5 rounded-full bg-terracotta text-white text-sm font-semibold"
          >
            Add First Dish
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {items.map((item) => (
            <article
              key={item.id}
              className="group bg-white rounded-3xl overflow-hidden border border-espresso/10 shadow-card hover:shadow-card-hover transition-all flex flex-col"
            >
              <div className="relative aspect-[4/3] bg-peach/30 overflow-hidden">
                <img
                  src={item.image_url}
                  alt={item.name}
                  className={`w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ${
                    !item.is_available ? "opacity-55 grayscale" : ""
                  }`}
                />
                <div className="absolute top-3 left-3 flex items-center gap-2">
                  <StatusBadge status={item.is_available ? "available" : "unavailable"} />
                  {item.is_vegetarian && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 text-[11px] font-semibold">
                      <Leaf className="w-3 h-3" /> Veg
                    </span>
                  )}
                </div>
                <span className="absolute bottom-3 right-3 px-3 py-1 rounded-full bg-white/95 text-sm font-bold text-terracotta-dark shadow">
                  ${Number(item.price).toFixed(2)}
                </span>
              </div>

              <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-terracotta">
                    {item.category_name || "Uncategorized"}
                  </p>
                  <h2 className="font-serif text-xl font-semibold text-espresso mt-0.5">
                    {item.name}
                  </h2>
                  <p className="text-xs text-cocoa mt-1.5 line-clamp-2 leading-relaxed">
                    {item.description}
                  </p>
                </div>

                <div className="pt-3 border-t border-espresso/10 flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 text-xs text-clay">
                    <Clock className="w-3.5 h-3.5 text-terracotta" /> {item.prep_time_min}m prep
                  </span>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleToggleAvailability(item)}
                      title={item.is_available ? "Disable item" : "Enable item"}
                      className={`p-2 rounded-full border text-xs transition ${
                        item.is_available
                          ? "bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100"
                          : "bg-stone-100 text-stone-600 border-stone-200 hover:bg-stone-200"
                      }`}
                    >
                      <Power className="w-3.5 h-3.5" />
                    </button>

                    <button
                      type="button"
                      onClick={() => openEditModal(item)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-cream border border-espresso/10 text-xs font-semibold text-espresso hover:bg-peach/50"
                    >
                      <Pencil className="w-3.5 h-3.5" /> Edit
                    </button>

                    <button
                      type="button"
                      onClick={() => setDeleteTarget(item)}
                      aria-label={`Delete ${item.name}`}
                      className="p-2 rounded-full text-clay hover:text-red-600 hover:bg-red-50 transition"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Add / Edit Food Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingItem ? `Edit "${editingItem.name}"` : "Add New Food Item"}
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <FormField label="Dish Name">
            <input
              required
              minLength={2}
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="e.g., Truffle Burrata Flatbread"
              className={inputClass}
            />
          </FormField>

          <div className="grid grid-cols-2 gap-3">
            <FormField label="Category">
              <select
                required
                value={form.category_id}
                onChange={(e) => setForm({ ...form, category_id: e.target.value })}
                className={inputClass}
              >
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </FormField>

            <FormField label="Price ($)">
              <input
                type="number"
                required
                step="0.01"
                min="0.50"
                max="10000"
                value={form.price}
                onChange={(e) => setForm({ ...form, price: e.target.value })}
                placeholder="16.50"
                className={inputClass}
              />
            </FormField>
          </div>

          <FormField label="Description">
            <textarea
              required
              minLength={5}
              rows={2}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Fresh ingredients, tasting notes, allergens..."
              className={inputClass}
            />
          </FormField>

          <ImageUploadField
            label="Dish Photograph"
            value={form.image_url}
            onChange={(url) => setForm({ ...form, image_url: url })}
          />

          <div className="grid grid-cols-2 gap-3 items-center">
            <FormField label="Prep Time (minutes)">
              <input
                type="number"
                min={1}
                max={180}
                value={form.prep_time_min}
                onChange={(e) => setForm({ ...form, prep_time_min: e.target.value })}
                className={inputClass}
              />
            </FormField>

            <div className="space-y-2 pt-4">
              <label className="flex items-center gap-2 text-xs font-semibold text-espresso">
                <input
                  type="checkbox"
                  checked={form.is_vegetarian}
                  onChange={(e) => setForm({ ...form, is_vegetarian: e.target.checked })}
                />
                Vegetarian dish
              </label>
              <label className="flex items-center gap-2 text-xs font-semibold text-espresso">
                <input
                  type="checkbox"
                  checked={form.is_available}
                  onChange={(e) => setForm({ ...form, is_available: e.target.checked })}
                />
                Available for order
              </label>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 rounded-full text-xs font-semibold text-cocoa hover:bg-cream"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2.5 rounded-full bg-terracotta hover:bg-terracotta-dark text-white text-xs font-semibold"
            >
              {saving ? "Saving..." : editingItem ? "Save Changes" : "Add Dish"}
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title="Remove Dish from Menu?"
        message={`Are you sure you want to remove "${deleteTarget?.name}"? Historical customer order records will remain preserved.`}
        confirmLabel="Remove Dish"
        danger
        busy={deleting}
      />
    </div>
  );
}
