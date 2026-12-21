import { useEffect, useState } from "react";
import { Plus, Pencil, Trash2 } from "lucide-react";
import api, { getErrorMessage } from "../api/client";
import { useToast } from "../context/ToastContext";
import Modal from "../components/Modal";
import StatusBadge from "../components/StatusBadge";
import LoadingSpinner from "../components/LoadingSpinner";

const EMPTY_FORM = {
  name: "",
  slug: "",
  description: "",
  image_url:
    "https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=800&q=80",
  display_order: 1,
  is_active: true,
};

export default function CategoriesPage() {
  const { showToast } = useToast();
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const loadCategories = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await api.get("/api/admin/categories");
      setCategories(res.data);
    } catch (err) {
      setError(getErrorMessage(err, "Failed to load food categories."));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCategories();
  }, []);

  const openCreateModal = () => {
    setEditingCategory(null);
    setForm({ ...EMPTY_FORM, display_order: categories.length + 1 });
    setModalOpen(true);
  };

  const openEditModal = (cat) => {
    setEditingCategory(cat);
    setForm({
      name: cat.name,
      slug: cat.slug,
      description: cat.description,
      image_url: cat.image_url,
      display_order: cat.display_order,
      is_active: cat.is_active,
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingCategory) {
        const res = await api.put(`/api/admin/categories/${editingCategory.id}`, form);
        setCategories((prev) =>
          prev.map((c) => (c.id === editingCategory.id ? res.data : c))
        );
        showToast(`Category '${res.data.name}' updated.`, "success");
      } else {
        const res = await api.post("/api/admin/categories", form);
        setCategories((prev) => [...prev, res.data]);
        showToast(`Category '${res.data.name}' created.`, "success");
      }
      setModalOpen(false);
    } catch (err) {
      showToast(getErrorMessage(err, "Could not save food category."), "error");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (cat) => {
    try {
      await api.delete(`/api/admin/categories/${cat.id}`);
      setCategories((prev) => prev.filter((c) => c.id !== cat.id));
      showToast(`Category '${cat.name}' deleted.`, "info");
    } catch (err) {
      showToast(getErrorMessage(err, "Cannot delete this category."), "error", 5000);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-terracotta">Taxonomy</p>
          <h1 className="font-serif text-3xl font-semibold text-espresso mt-1">
            Food Category Management
          </h1>
          <p className="text-sm text-cocoa mt-1">
            Add, edit, or safely remove culinary categories. Categories tied to historical orders
            are protected from deletion.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-terracotta hover:bg-terracotta-dark text-white text-sm font-semibold shadow-sm transition self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" /> Add Category
        </button>
      </div>

      {error && (
        <div className="rounded-2xl bg-red-50 border border-red-200 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <LoadingSpinner label="Loading categories..." />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {categories.map((cat) => (
            <div
              key={cat.id}
              className="bg-white rounded-3xl overflow-hidden border border-espresso/10 shadow-card flex flex-col"
            >
              <div className="relative h-40 bg-peach/30">
                <img
                  src={cat.image_url}
                  alt={cat.name}
                  className="w-full h-full object-cover"
                />
                <div className="absolute top-3 left-3 flex items-center gap-2">
                  <StatusBadge status={cat.is_active ? "active" : "inactive"} />
                  <span className="px-2.5 py-0.5 rounded-full bg-white/95 text-[11px] font-bold text-espresso">
                    #{cat.display_order}
                  </span>
                </div>
              </div>

              <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                <div>
                  <h2 className="font-serif text-xl font-semibold text-espresso">{cat.name}</h2>
                  <p className="text-xs text-clay mt-0.5">/{cat.slug}</p>
                  <p className="text-xs text-cocoa mt-2 line-clamp-2">{cat.description}</p>
                </div>

                <div className="pt-3 border-t border-espresso/10 flex items-center justify-between gap-2">
                  <span className="text-xs text-clay">
                    {cat.food_item_count} dishes · {cat.order_usage_count} order refs
                  </span>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => openEditModal(cat)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-cream border border-espresso/10 text-xs font-semibold text-espresso hover:bg-peach/50"
                    >
                      <Pencil className="w-3.5 h-3.5" /> Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(cat)}
                      title={
                        cat.order_usage_count > 0
                          ? "Protected: referenced in historical orders"
                          : "Delete category"
                      }
                      className="p-2 rounded-full text-clay hover:text-red-600 hover:bg-red-50 transition"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingCategory ? `Edit "${editingCategory.name}"` : "Add Food Category"}
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-cocoa mb-1">Category Name</label>
            <input
              required
              minLength={2}
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="e.g., Wood-Fired Tapas"
              className="w-full px-3.5 py-2.5 text-sm rounded-2xl bg-cream border border-espresso/10"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-cocoa mb-1">
                Slug (optional)
              </label>
              <input
                value={form.slug}
                onChange={(e) => setForm({ ...form, slug: e.target.value })}
                placeholder="auto-generated"
                className="w-full px-3.5 py-2.5 text-sm rounded-2xl bg-cream border border-espresso/10"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-cocoa mb-1">Display Order</label>
              <input
                type="number"
                min={0}
                value={form.display_order}
                onChange={(e) => setForm({ ...form, display_order: Number(e.target.value) })}
                className="w-full px-3.5 py-2.5 text-sm rounded-2xl bg-cream border border-espresso/10"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-cocoa mb-1">Description</label>
            <input
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Short editorial description..."
              className="w-full px-3.5 py-2.5 text-sm rounded-2xl bg-cream border border-espresso/10"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-cocoa mb-1">Cover Image URL</label>
            <input
              required
              value={form.image_url}
              onChange={(e) => setForm({ ...form, image_url: e.target.value })}
              className="w-full px-3.5 py-2.5 text-sm rounded-2xl bg-cream border border-espresso/10"
            />
          </div>

          <label className="flex items-center gap-2 text-xs font-semibold text-espresso">
            <input
              type="checkbox"
              checked={form.is_active}
              onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
            />
            Active in storefront discovery
          </label>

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
              {saving ? "Saving..." : editingCategory ? "Save Changes" : "Create Category"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
