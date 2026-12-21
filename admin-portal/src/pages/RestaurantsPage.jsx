import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import {
  Search,
  CheckCircle2,
  XCircle,
  Eye,
  FileText,
  Power,
  Star,
} from "lucide-react";
import api, { getErrorMessage } from "../api/client";
import { useToast } from "../context/ToastContext";
import StatusBadge from "../components/StatusBadge";
import Modal from "../components/Modal";
import LoadingSpinner from "../components/LoadingSpinner";

export default function RestaurantsPage() {
  const [searchParams] = useSearchParams();
  const { showToast } = useToast();

  const [restaurants, setRestaurants] = useState([]);
  const [search, setSearch] = useState("");
  const [approvalFilter, setApprovalFilter] = useState(
    searchParams.get("approval") || "all"
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [selectedRest, setSelectedRest] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectReason, setRejectReason] = useState("");
  const [actionBusy, setActionBusy] = useState(false);

  const loadRestaurants = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await api.get("/api/admin/restaurants", {
        params: {
          search: search.trim() || undefined,
          approval_status: approvalFilter !== "all" ? approvalFilter : undefined,
        },
      });
      setRestaurants(res.data);
    } catch (err) {
      setError(getErrorMessage(err, "Failed to load restaurants."));
    } finally {
      setLoading(false);
    }
  }, [search, approvalFilter]);

  useEffect(() => {
    loadRestaurants();
  }, [loadRestaurants]);

  const openDetail = async (id) => {
    setDetailLoading(true);
    try {
      const res = await api.get(`/api/admin/restaurants/${id}`);
      setSelectedRest(res.data);
    } catch (err) {
      showToast(getErrorMessage(err, "Failed to load restaurant details."), "error");
    } finally {
      setDetailLoading(false);
    }
  };

  const handleApprove = async (rest) => {
    setActionBusy(true);
    try {
      const res = await api.post(`/api/admin/restaurants/${rest.id}/approve`);
      setRestaurants((prev) => prev.map((r) => (r.id === rest.id ? res.data : r)));
      if (selectedRest?.id === rest.id) {
        await openDetail(rest.id);
      }
      showToast(`${rest.name} approved and activated!`, "success");
    } catch (err) {
      showToast(getErrorMessage(err, "Could not approve restaurant."), "error");
    } finally {
      setActionBusy(false);
    }
  };

  const handleRejectSubmit = async (e) => {
    e.preventDefault();
    if (!rejectTarget) return;
    setActionBusy(true);
    try {
      const res = await api.post(`/api/admin/restaurants/${rejectTarget.id}/reject`, {
        reason: rejectReason,
      });
      setRestaurants((prev) => prev.map((r) => (r.id === rejectTarget.id ? res.data : r)));
      if (selectedRest?.id === rejectTarget.id) {
        await openDetail(rejectTarget.id);
      }
      showToast(`${rejectTarget.name} application rejected.`, "info");
      setRejectTarget(null);
      setRejectReason("");
    } catch (err) {
      showToast(getErrorMessage(err, "Could not reject restaurant."), "error");
    } finally {
      setActionBusy(false);
    }
  };

  const handleToggleActive = async (rest) => {
    try {
      const res = await api.patch(`/api/admin/restaurants/${rest.id}/status`, {
        is_active: !rest.is_active,
      });
      setRestaurants((prev) => prev.map((r) => (r.id === rest.id ? res.data : r)));
      showToast(
        `${rest.name} ${res.data.is_active ? "activated" : "deactivated"}.`,
        "success"
      );
    } catch (err) {
      showToast(getErrorMessage(err, "Unable to change active state."), "error");
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-terracotta">
          Partner Kitchens
        </p>
        <h1 className="font-serif text-3xl font-semibold text-espresso mt-1">
          Restaurant Management
        </h1>
        <p className="text-sm text-cocoa mt-1">
          Review onboarding documents, approve or reject registrations, and manage active kitchens.
        </p>
      </div>

      {/* Filter Bar */}
      <div className="bg-white rounded-3xl p-4 border border-espresso/10 shadow-card flex flex-col md:flex-row gap-3 items-stretch md:items-center">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-clay absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by restaurant name, cuisine, city, or owner..."
            className="w-full pl-10 pr-4 py-2.5 text-sm rounded-2xl bg-cream border border-espresso/10 focus:outline-none focus:ring-2 focus:ring-terracotta/30"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          {["all", "pending", "approved", "rejected"].map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setApprovalFilter(tab)}
              className={`px-4 py-2 rounded-full text-xs font-semibold capitalize border transition ${
                approvalFilter === tab
                  ? "bg-terracotta text-white border-terracotta"
                  : "bg-cream text-cocoa border-espresso/10 hover:bg-peach/50"
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="rounded-2xl bg-red-50 border border-red-200 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <LoadingSpinner label="Loading restaurants..." />
      ) : (
        <div className="bg-white rounded-3xl border border-espresso/10 shadow-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-cream/60 text-[11px] font-bold uppercase tracking-wider text-clay border-b border-espresso/10">
                  <th className="py-3.5 px-6">Restaurant</th>
                  <th className="py-3.5 px-4">Owner &amp; City</th>
                  <th className="py-3.5 px-4">Approval</th>
                  <th className="py-3.5 px-4">Visibility</th>
                  <th className="py-3.5 px-4">Dishes / Docs</th>
                  <th className="py-3.5 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-espresso/10 text-sm">
                {restaurants.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-clay">
                      No restaurants matched your filters.
                    </td>
                  </tr>
                ) : (
                  restaurants.map((rest) => (
                    <tr key={rest.id} className="hover:bg-cream/40 transition">
                      <td className="py-3.5 px-6">
                        <div className="flex items-center gap-3">
                          <img
                            src={rest.image_url}
                            alt={rest.name}
                            className="w-12 h-12 rounded-2xl object-cover shrink-0 bg-peach/40"
                          />
                          <div>
                            <p className="font-semibold text-espresso">{rest.name}</p>
                            <p className="text-xs text-terracotta font-medium">
                              {rest.cuisine_type}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="text-espresso font-medium">{rest.owner_name || "Partner"}</p>
                        <p className="text-xs text-clay">{rest.city}</p>
                      </td>
                      <td className="py-3.5 px-4">
                        <StatusBadge status={rest.approval_status} />
                      </td>
                      <td className="py-3.5 px-4">
                        <StatusBadge status={rest.is_active ? "active" : "inactive"} />
                      </td>
                      <td className="py-3.5 px-4 text-xs text-cocoa">
                        {rest.dish_count} dishes · {rest.document_count} docs
                      </td>
                      <td className="py-3.5 px-6">
                        <div className="flex items-center justify-end gap-2 flex-wrap">
                          <button
                            type="button"
                            onClick={() => openDetail(rest.id)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-cream border border-espresso/10 text-xs font-semibold text-espresso hover:bg-peach/50"
                          >
                            <Eye className="w-3.5 h-3.5" /> Info
                          </button>

                          {rest.approval_status !== "approved" && (
                            <button
                              type="button"
                              disabled={actionBusy}
                              onClick={() => handleApprove(rest)}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" /> Approve
                            </button>
                          )}

                          {rest.approval_status === "pending" && (
                            <button
                              type="button"
                              onClick={() => {
                                setRejectTarget(rest);
                                setRejectReason("");
                              }}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-xs font-semibold"
                            >
                              <XCircle className="w-3.5 h-3.5" /> Reject
                            </button>
                          )}

                          {rest.approval_status === "approved" && (
                            <button
                              type="button"
                              onClick={() => handleToggleActive(rest)}
                              className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold border ${
                                rest.is_active
                                  ? "bg-stone-100 text-stone-700 hover:bg-stone-200 border-stone-200"
                                  : "bg-emerald-50 text-emerald-800 hover:bg-emerald-100 border-emerald-200"
                              }`}
                            >
                              <Power className="w-3.5 h-3.5" />
                              {rest.is_active ? "Deactivate" : "Activate"}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Restaurant Details & Compliance Documents Modal */}
      <Modal
        open={Boolean(selectedRest) || detailLoading}
        onClose={() => setSelectedRest(null)}
        title={selectedRest?.name || "Restaurant Information"}
        subtitle={selectedRest?.cuisine_type}
      >
        {detailLoading ? (
          <LoadingSpinner label="Loading restaurant profile..." />
        ) : (
          selectedRest && (
            <div className="space-y-5 text-sm">
              <div className="flex flex-col sm:flex-row gap-4">
                <img
                  src={selectedRest.image_url}
                  alt={selectedRest.name}
                  className="w-full sm:w-40 h-32 rounded-2xl object-cover shrink-0"
                />
                <div className="space-y-2 flex-1">
                  <div className="flex flex-wrap gap-2">
                    <StatusBadge status={selectedRest.approval_status} />
                    <StatusBadge status={selectedRest.is_active ? "active" : "inactive"} />
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-cream border border-espresso/10 text-xs font-semibold">
                      <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                      {Number(selectedRest.rating).toFixed(1)}
                    </span>
                  </div>
                  <p className="text-cocoa text-xs leading-relaxed">{selectedRest.description}</p>
                  <p className="text-xs text-espresso">
                    <strong>Owner:</strong> {selectedRest.owner_name} ({selectedRest.owner_email}) ·{" "}
                    {selectedRest.phone}
                  </p>
                  <p className="text-xs text-clay">
                    <strong>Address:</strong> {selectedRest.address}
                  </p>
                </div>
              </div>

              {selectedRest.rejection_reason && (
                <div className="p-3 rounded-2xl bg-red-50 border border-red-200 text-xs text-red-800">
                  <strong>Rejection Reason:</strong> {selectedRest.rejection_reason}
                </div>
              )}

              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="p-3 rounded-2xl bg-cream border border-espresso/10">
                  <p className="text-[11px] text-clay font-semibold uppercase">Orders</p>
                  <p className="font-serif text-xl font-semibold text-espresso">
                    {selectedRest.total_orders}
                  </p>
                </div>
                <div className="p-3 rounded-2xl bg-cream border border-espresso/10">
                  <p className="text-[11px] text-clay font-semibold uppercase">Revenue</p>
                  <p className="font-serif text-xl font-semibold text-terracotta-dark">
                    ${Number(selectedRest.total_revenue).toFixed(2)}
                  </p>
                </div>
                <div className="p-3 rounded-2xl bg-cream border border-espresso/10">
                  <p className="text-[11px] text-clay font-semibold uppercase">Menu Items</p>
                  <p className="font-serif text-xl font-semibold text-espresso">
                    {selectedRest.dish_count}
                  </p>
                </div>
              </div>

              <div>
                <h4 className="font-semibold text-sm text-espresso flex items-center gap-1.5 mb-2">
                  <FileText className="w-4 h-4 text-terracotta" /> Submitted Verification Documents
                </h4>
                {selectedRest.documents.length === 0 ? (
                  <p className="text-xs text-clay">No documents on file.</p>
                ) : (
                  <div className="space-y-2">
                    {selectedRest.documents.map((doc) => (
                      <div
                        key={doc.id}
                        className="p-3 rounded-2xl bg-cream border border-espresso/10 flex items-center justify-between gap-2 text-xs"
                      >
                        <div>
                          <p className="font-semibold text-espresso">{doc.document_type}</p>
                          <p className="text-clay">Ref: {doc.document_number}</p>
                        </div>
                        <StatusBadge status={doc.status} />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )
        )}
      </Modal>

      {/* Rejection Reason Modal */}
      <Modal
        open={Boolean(rejectTarget)}
        onClose={() => setRejectTarget(null)}
        title="Reject Restaurant Application"
        subtitle={rejectTarget?.name}
        maxWidth="max-w-md"
      >
        <form onSubmit={handleRejectSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-cocoa mb-1.5">
              Reason for Rejection (recorded in audit trail)
            </label>
            <textarea
              required
              minLength={3}
              rows={3}
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="e.g., Missing food hygiene certificate or incomplete tax registration..."
              className="w-full px-3.5 py-2.5 text-sm rounded-2xl bg-cream border border-espresso/10 focus:outline-none focus:ring-2 focus:ring-terracotta/30"
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setRejectTarget(null)}
              className="px-4 py-2 rounded-full text-xs font-semibold text-cocoa hover:bg-cream"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={actionBusy}
              className="px-5 py-2 rounded-full bg-red-600 hover:bg-red-700 text-white text-xs font-semibold"
            >
              {actionBusy ? "Rejecting..." : "Confirm Rejection"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
