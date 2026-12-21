import { useCallback, useEffect, useState } from "react";
import { Search, Eye, CheckCircle2, XCircle, Power, Star } from "lucide-react";
import api, { getErrorMessage } from "../api/client";
import { useToast } from "../context/ToastContext";
import StatusBadge from "../components/StatusBadge";
import Modal from "../components/Modal";
import LoadingSpinner from "../components/LoadingSpinner";

export default function DeliveryPartnersPage() {
  const { showToast } = useToast();
  const [partners, setPartners] = useState([]);
  const [search, setSearch] = useState("");
  const [approvalFilter, setApprovalFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [selectedPartner, setSelectedPartner] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const [rejectTarget, setRejectTarget] = useState(null);
  const [rejectReason, setRejectReason] = useState("");

  const loadPartners = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await api.get("/api/admin/delivery-partners", {
        params: {
          search: search.trim() || undefined,
          approval_status: approvalFilter !== "all" ? approvalFilter : undefined,
        },
      });
      setPartners(res.data);
    } catch (err) {
      setError(getErrorMessage(err, "Failed to load delivery partners."));
    } finally {
      setLoading(false);
    }
  }, [search, approvalFilter]);

  useEffect(() => {
    loadPartners();
  }, [loadPartners]);

  const openDetail = async (id) => {
    setDetailLoading(true);
    try {
      const res = await api.get(`/api/admin/delivery-partners/${id}`);
      setSelectedPartner(res.data);
    } catch (err) {
      showToast(getErrorMessage(err, "Could not load partner details."), "error");
    } finally {
      setDetailLoading(false);
    }
  };

  const handleApprove = async (partner) => {
    try {
      const res = await api.post(`/api/admin/delivery-partners/${partner.id}/approve`);
      setPartners((prev) => prev.map((p) => (p.id === partner.id ? res.data : p)));
      showToast(`${partner.full_name} approved and activated.`, "success");
    } catch (err) {
      showToast(getErrorMessage(err, "Could not approve partner."), "error");
    }
  };

  const handleReject = async (e) => {
    e.preventDefault();
    if (!rejectTarget) return;
    try {
      const res = await api.post(`/api/admin/delivery-partners/${rejectTarget.id}/reject`, {
        reason: rejectReason,
      });
      setPartners((prev) => prev.map((p) => (p.id === rejectTarget.id ? res.data : p)));
      showToast(`${rejectTarget.full_name} rejected.`, "info");
      setRejectTarget(null);
      setRejectReason("");
    } catch (err) {
      showToast(getErrorMessage(err, "Could not reject partner."), "error");
    }
  };

  const handleToggleStatus = async (partner) => {
    try {
      const res = await api.patch(`/api/admin/delivery-partners/${partner.id}/status`, {
        is_active: !partner.is_active,
      });
      setPartners((prev) => prev.map((p) => (p.id === partner.id ? res.data : p)));
      showToast(
        `${partner.full_name} ${res.data.is_active ? "activated" : "deactivated"}.`,
        "success"
      );
    } catch (err) {
      showToast(getErrorMessage(err, "Unable to update partner status."), "error");
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-terracotta">Logistics</p>
        <h1 className="font-serif text-3xl font-semibold text-espresso mt-1">
          Delivery Partner Management
        </h1>
        <p className="text-sm text-cocoa mt-1">
          Verify rider registrations, inspect delivery history, and manage active fleet accounts.
        </p>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-3xl p-4 border border-espresso/10 shadow-card flex flex-col md:flex-row gap-3 items-stretch md:items-center">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-clay absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by rider name, email, city, or vehicle plate..."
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
        <LoadingSpinner label="Loading delivery partners..." />
      ) : (
        <div className="bg-white rounded-3xl border border-espresso/10 shadow-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-cream/60 text-[11px] font-bold uppercase tracking-wider text-clay border-b border-espresso/10">
                  <th className="py-3.5 px-6">Partner</th>
                  <th className="py-3.5 px-4">Vehicle &amp; City</th>
                  <th className="py-3.5 px-4">Approval</th>
                  <th className="py-3.5 px-4">Account</th>
                  <th className="py-3.5 px-4">Deliveries / Rating</th>
                  <th className="py-3.5 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-espresso/10 text-sm">
                {partners.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-clay">
                      No delivery partners matched your search.
                    </td>
                  </tr>
                ) : (
                  partners.map((p) => (
                    <tr key={p.id} className="hover:bg-cream/40 transition">
                      <td className="py-3.5 px-6">
                        <p className="font-semibold text-espresso">{p.full_name}</p>
                        <p className="text-xs text-clay">
                          {p.email} · {p.phone}
                        </p>
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="text-espresso font-medium">
                          {p.vehicle_type} ({p.vehicle_number})
                        </p>
                        <p className="text-xs text-clay">{p.city}</p>
                      </td>
                      <td className="py-3.5 px-4">
                        <StatusBadge status={p.approval_status} />
                      </td>
                      <td className="py-3.5 px-4">
                        <StatusBadge status={p.is_active ? "active" : "inactive"} />
                      </td>
                      <td className="py-3.5 px-4 text-xs text-cocoa">
                        <span className="font-semibold text-espresso">{p.total_deliveries}</span>{" "}
                        trips ·{" "}
                        <span className="inline-flex items-center gap-0.5 font-semibold">
                          <Star className="w-3 h-3 fill-amber-400 text-amber-500" />
                          {Number(p.rating).toFixed(1)}
                        </span>
                      </td>
                      <td className="py-3.5 px-6">
                        <div className="flex items-center justify-end gap-2 flex-wrap">
                          <button
                            type="button"
                            onClick={() => openDetail(p.id)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-cream border border-espresso/10 text-xs font-semibold text-espresso hover:bg-peach/50"
                          >
                            <Eye className="w-3.5 h-3.5" /> Details
                          </button>

                          {p.approval_status !== "approved" && (
                            <button
                              type="button"
                              onClick={() => handleApprove(p)}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                            >
                              <CheckCircle2 className="w-3.5 h-3.5" /> Approve
                            </button>
                          )}

                          {p.approval_status === "pending" && (
                            <button
                              type="button"
                              onClick={() => {
                                setRejectTarget(p);
                                setRejectReason("");
                              }}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-xs font-semibold"
                            >
                              <XCircle className="w-3.5 h-3.5" /> Reject
                            </button>
                          )}

                          {p.approval_status === "approved" && (
                            <button
                              type="button"
                              onClick={() => handleToggleStatus(p)}
                              className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold border ${
                                p.is_active
                                  ? "bg-stone-100 text-stone-700 hover:bg-stone-200 border-stone-200"
                                  : "bg-emerald-50 text-emerald-800 hover:bg-emerald-100 border-emerald-200"
                              }`}
                            >
                              <Power className="w-3.5 h-3.5" />
                              {p.is_active ? "Deactivate" : "Activate"}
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

      {/* Partner Detail Modal */}
      <Modal
        open={Boolean(selectedPartner) || detailLoading}
        onClose={() => setSelectedPartner(null)}
        title={selectedPartner?.full_name || "Partner Details"}
        subtitle={
          selectedPartner
            ? `${selectedPartner.vehicle_type} · ${selectedPartner.vehicle_number} · ${selectedPartner.city}`
            : ""
        }
      >
        {detailLoading ? (
          <LoadingSpinner label="Loading partner profile..." />
        ) : (
          selectedPartner && (
            <div className="space-y-4 text-sm">
              <div className="flex flex-wrap gap-2">
                <StatusBadge status={selectedPartner.approval_status} />
                <StatusBadge status={selectedPartner.is_active ? "active" : "inactive"} />
              </div>

              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="p-3 rounded-2xl bg-cream border border-espresso/10">
                  <p className="text-[11px] font-semibold text-clay uppercase">Deliveries</p>
                  <p className="font-serif text-xl font-semibold text-espresso">
                    {selectedPartner.total_deliveries}
                  </p>
                </div>
                <div className="p-3 rounded-2xl bg-cream border border-espresso/10">
                  <p className="text-[11px] font-semibold text-clay uppercase">Active Tasks</p>
                  <p className="font-serif text-xl font-semibold text-terracotta-dark">
                    {selectedPartner.active_assignments}
                  </p>
                </div>
                <div className="p-3 rounded-2xl bg-cream border border-espresso/10">
                  <p className="text-[11px] font-semibold text-clay uppercase">Rating</p>
                  <p className="font-serif text-xl font-semibold text-espresso">
                    {Number(selectedPartner.rating).toFixed(2)}
                  </p>
                </div>
              </div>

              {selectedPartner.rejection_reason && (
                <div className="p-3 rounded-2xl bg-red-50 border border-red-200 text-xs text-red-800">
                  <strong>Rejection Reason:</strong> {selectedPartner.rejection_reason}
                </div>
              )}

              <div>
                <h4 className="font-semibold text-sm text-espresso mb-2">
                  Recent Delivery Assignments
                </h4>
                {selectedPartner.recent_assignments.length === 0 ? (
                  <p className="text-xs text-clay">No delivery assignments recorded yet.</p>
                ) : (
                  <div className="rounded-2xl border border-espresso/10 divide-y divide-espresso/10">
                    {selectedPartner.recent_assignments.map((a) => (
                      <div key={a.id} className="p-3 flex items-center justify-between text-xs">
                        <div>
                          <p className="font-semibold text-espresso">
                            {a.order_number} · {a.restaurant_name}
                          </p>
                          <p className="text-clay">
                            Assigned {new Date(a.assigned_at).toLocaleString()}
                          </p>
                        </div>
                        <StatusBadge status={a.status} />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )
        )}
      </Modal>

      {/* Reject Partner Modal */}
      <Modal
        open={Boolean(rejectTarget)}
        onClose={() => setRejectTarget(null)}
        title="Reject Partner Registration"
        subtitle={rejectTarget?.full_name}
        maxWidth="max-w-md"
      >
        <form onSubmit={handleReject} className="space-y-4">
          <textarea
            required
            minLength={3}
            rows={3}
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            placeholder="Reason for rejecting this delivery partner application..."
            className="w-full px-3.5 py-2.5 text-sm rounded-2xl bg-cream border border-espresso/10 focus:outline-none focus:ring-2 focus:ring-terracotta/30"
          />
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
              className="px-5 py-2 rounded-full bg-red-600 hover:bg-red-700 text-white text-xs font-semibold"
            >
              Confirm Rejection
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
