import { useCallback, useEffect, useState } from "react";
import { Search, Eye, UserCheck, UserX, MapPin } from "lucide-react";
import api, { getErrorMessage } from "../api/client";
import { useToast } from "../context/ToastContext";
import StatusBadge from "../components/StatusBadge";
import Modal from "../components/Modal";
import LoadingSpinner from "../components/LoadingSpinner";

export default function CustomersPage() {
  const { showToast } = useToast();
  const [customers, setCustomers] = useState([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const loadCustomers = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await api.get("/api/admin/customers", {
        params: {
          search: search.trim() || undefined,
          status: statusFilter !== "all" ? statusFilter : undefined,
        },
      });
      setCustomers(res.data);
    } catch (err) {
      setError(getErrorMessage(err, "Failed to load customers."));
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter]);

  useEffect(() => {
    loadCustomers();
  }, [loadCustomers]);

  const openCustomerDetail = async (id) => {
    setDetailLoading(true);
    try {
      const res = await api.get(`/api/admin/customers/${id}`);
      setSelectedCustomer(res.data);
    } catch (err) {
      showToast(getErrorMessage(err, "Could not load customer details."), "error");
    } finally {
      setDetailLoading(false);
    }
  };

  const handleToggleStatus = async (customer) => {
    try {
      const res = await api.patch(`/api/admin/customers/${customer.id}/status`, {
        is_active: !customer.is_active,
      });
      setCustomers((prev) => prev.map((c) => (c.id === customer.id ? res.data : c)));
      if (selectedCustomer?.id === customer.id) {
        setSelectedCustomer((prev) => ({ ...prev, is_active: res.data.is_active }));
      }
      showToast(
        `${customer.full_name} ${res.data.is_active ? "activated" : "deactivated"}.`,
        "success"
      );
    } catch (err) {
      showToast(getErrorMessage(err, "Failed to update customer status."), "error");
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-widest text-terracotta">Directory</p>
        <h1 className="font-serif text-3xl font-semibold text-espresso mt-1">
          Customer Management
        </h1>
        <p className="text-sm text-cocoa mt-1">
          Search customer profiles, inspect saved addresses &amp; order history, and manage access.
        </p>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-3xl p-4 border border-espresso/10 shadow-card flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-clay absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by customer name, email, or phone..."
            className="w-full pl-10 pr-4 py-2.5 text-sm rounded-2xl bg-cream border border-espresso/10 focus:outline-none focus:ring-2 focus:ring-terracotta/30"
          />
        </div>

        <select
          aria-label="Filter customer status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-4 py-2.5 text-sm rounded-2xl bg-cream border border-espresso/10 focus:outline-none"
        >
          <option value="all">All Accounts</option>
          <option value="active">Active Only</option>
          <option value="inactive">Deactivated Only</option>
        </select>
      </div>

      {error && (
        <div className="rounded-2xl bg-red-50 border border-red-200 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <LoadingSpinner label="Loading customers..." />
      ) : (
        <div className="bg-white rounded-3xl border border-espresso/10 shadow-card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-cream/60 text-[11px] font-bold uppercase tracking-wider text-clay border-b border-espresso/10">
                  <th className="py-3.5 px-6">Customer</th>
                  <th className="py-3.5 px-4">Phone</th>
                  <th className="py-3.5 px-4">Orders</th>
                  <th className="py-3.5 px-4">Total Spent</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-6 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-espresso/10 text-sm">
                {customers.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-clay">
                      No customers matched your search.
                    </td>
                  </tr>
                ) : (
                  customers.map((c) => (
                    <tr key={c.id} className="hover:bg-cream/40 transition">
                      <td className="py-3.5 px-6">
                        <p className="font-semibold text-espresso">{c.full_name}</p>
                        <p className="text-xs text-clay">{c.email}</p>
                      </td>
                      <td className="py-3.5 px-4 text-cocoa">{c.phone || "—"}</td>
                      <td className="py-3.5 px-4 font-semibold text-espresso">{c.order_count}</td>
                      <td className="py-3.5 px-4 font-bold text-terracotta-dark">
                        ${Number(c.total_spent).toFixed(2)}
                      </td>
                      <td className="py-3.5 px-4">
                        <StatusBadge status={c.is_active ? "active" : "inactive"} />
                      </td>
                      <td className="py-3.5 px-6">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => openCustomerDetail(c.id)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-cream border border-espresso/10 text-xs font-semibold text-espresso hover:bg-peach/50 transition"
                          >
                            <Eye className="w-3.5 h-3.5" /> View
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleStatus(c)}
                            className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold transition ${
                              c.is_active
                                ? "bg-red-50 text-red-700 hover:bg-red-100 border border-red-200"
                                : "bg-emerald-50 text-emerald-800 hover:bg-emerald-100 border border-emerald-200"
                            }`}
                          >
                            {c.is_active ? (
                              <>
                                <UserX className="w-3.5 h-3.5" /> Deactivate
                              </>
                            ) : (
                              <>
                                <UserCheck className="w-3.5 h-3.5" /> Activate
                              </>
                            )}
                          </button>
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

      {/* Customer Detail Modal */}
      <Modal
        open={Boolean(selectedCustomer) || detailLoading}
        onClose={() => setSelectedCustomer(null)}
        title={selectedCustomer?.full_name || "Customer Details"}
        subtitle={selectedCustomer?.email}
      >
        {detailLoading ? (
          <LoadingSpinner label="Loading customer details..." />
        ) : (
          selectedCustomer && (
            <div className="space-y-5">
              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="p-3 rounded-2xl bg-cream border border-espresso/10">
                  <p className="text-[11px] font-semibold text-clay uppercase">Orders</p>
                  <p className="font-serif text-2xl font-semibold text-espresso">
                    {selectedCustomer.order_count}
                  </p>
                </div>
                <div className="p-3 rounded-2xl bg-cream border border-espresso/10">
                  <p className="text-[11px] font-semibold text-clay uppercase">Total Spent</p>
                  <p className="font-serif text-2xl font-semibold text-terracotta-dark">
                    ${Number(selectedCustomer.total_spent).toFixed(2)}
                  </p>
                </div>
                <div className="p-3 rounded-2xl bg-cream border border-espresso/10">
                  <p className="text-[11px] font-semibold text-clay uppercase">Status</p>
                  <div className="mt-1">
                    <StatusBadge status={selectedCustomer.is_active ? "active" : "inactive"} />
                  </div>
                </div>
              </div>

              <div>
                <h4 className="font-semibold text-sm text-espresso flex items-center gap-1.5 mb-2">
                  <MapPin className="w-4 h-4 text-terracotta" /> Saved Addresses (
                  {selectedCustomer.addresses.length})
                </h4>
                {selectedCustomer.addresses.length === 0 ? (
                  <p className="text-xs text-clay">No saved addresses.</p>
                ) : (
                  <div className="space-y-2">
                    {selectedCustomer.addresses.map((addr) => (
                      <div
                        key={addr.id}
                        className="p-3 rounded-2xl bg-cream border border-espresso/10 text-xs"
                      >
                        <span className="font-bold text-terracotta-dark uppercase">
                          {addr.label}
                        </span>{" "}
                        — {addr.street_address}, {addr.city} {addr.postal_code}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <h4 className="font-semibold text-sm text-espresso mb-2">Recent Orders</h4>
                {selectedCustomer.recent_orders.length === 0 ? (
                  <p className="text-xs text-clay">No orders placed yet.</p>
                ) : (
                  <div className="divide-y divide-espresso/10 rounded-2xl border border-espresso/10">
                    {selectedCustomer.recent_orders.map((o) => (
                      <div
                        key={o.id}
                        className="p-3 flex items-center justify-between text-xs gap-2"
                      >
                        <div>
                          <p className="font-semibold text-espresso">
                            {o.order_number} · {o.restaurant_name}
                          </p>
                          <p className="text-clay">{new Date(o.created_at).toLocaleString()}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <StatusBadge status={o.status} />
                          <span className="font-bold text-espresso">
                            ${Number(o.total_amount).toFixed(2)}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )
        )}
      </Modal>
    </div>
  );
}
