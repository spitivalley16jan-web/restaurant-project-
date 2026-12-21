import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { UserCog, KeyRound, LogOut, History } from "lucide-react";
import api, { getErrorMessage } from "../api/client";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import LoadingSpinner from "../components/LoadingSpinner";

export default function ProfilePage() {
  const { admin, logout, updateAdminState } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState(admin?.full_name || "");
  const [phone, setPhone] = useState(admin?.phone || "");
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [changingPassword, setChangingPassword] = useState(false);

  const [auditLogs, setAuditLogs] = useState([]);
  const [logsLoading, setLogsLoading] = useState(true);

  useEffect(() => {
    if (admin) {
      setFullName(admin.full_name || "");
      setPhone(admin.phone || "");
    }
  }, [admin]);

  useEffect(() => {
    api
      .get("/api/admin/audit-logs", { params: { limit: 20 } })
      .then((res) => setAuditLogs(res.data))
      .catch(() => {})
      .finally(() => setLogsLoading(false));
  }, []);

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await api.put("/api/admin/profile", { full_name: fullName, phone });
      updateAdminState(res.data);
      showToast("Administrator profile updated.", "success");
    } catch (err) {
      showToast(getErrorMessage(err, "Failed to update profile."), "error");
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setChangingPassword(true);
    try {
      const res = await api.put("/api/admin/profile/password", {
        current_password: currentPassword,
        new_password: newPassword,
      });
      setCurrentPassword("");
      setNewPassword("");
      showToast(res.data.message || "Password updated.", "success");
    } catch (err) {
      showToast(getErrorMessage(err, "Could not change password."), "error");
    } finally {
      setChangingPassword(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    showToast("Logged out of Admin Console", "info");
    navigate("/login");
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-terracotta">Account</p>
          <h1 className="font-serif text-3xl font-semibold text-espresso mt-1">
            Admin Profile &amp; Audit Trail
          </h1>
          <p className="text-sm text-cocoa">{admin?.email}</p>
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
        <div className="lg:col-span-5 space-y-6">
          <form
            onSubmit={handleUpdateProfile}
            className="bg-white rounded-3xl p-6 border border-espresso/10 shadow-card space-y-4"
          >
            <h2 className="font-serif text-xl font-semibold text-espresso flex items-center gap-2">
              <UserCog className="w-5 h-5 text-terracotta" /> Administrator Details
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
                value={admin?.email || ""}
                className="w-full px-3.5 py-2.5 text-sm rounded-2xl bg-cream-dark/60 border border-espresso/10 text-clay"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-cocoa mb-1">Phone</label>
              <input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm rounded-2xl bg-cream border border-espresso/10"
              />
            </div>

            <button
              type="submit"
              disabled={savingProfile}
              className="w-full py-2.5 rounded-full bg-terracotta hover:bg-terracotta-dark text-white text-sm font-semibold transition"
            >
              {savingProfile ? "Saving..." : "Save Profile"}
            </button>
          </form>

          <form
            onSubmit={handleChangePassword}
            className="bg-white rounded-3xl p-6 border border-espresso/10 shadow-card space-y-4"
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
              disabled={changingPassword}
              className="w-full py-2.5 rounded-full bg-espresso hover:bg-cocoa text-white text-sm font-semibold transition"
            >
              {changingPassword ? "Updating..." : "Update Password"}
            </button>
          </form>
        </div>

        <div className="lg:col-span-7 bg-white rounded-3xl p-6 border border-espresso/10 shadow-card space-y-4">
          <h2 className="font-serif text-xl font-semibold text-espresso flex items-center gap-2">
            <History className="w-5 h-5 text-terracotta" /> Timestamped Administrative Audit Log
          </h2>

          {logsLoading ? (
            <LoadingSpinner label="Loading audit logs..." />
          ) : auditLogs.length === 0 ? (
            <p className="text-sm text-clay py-8 text-center">No audit entries yet.</p>
          ) : (
            <div className="space-y-2.5 max-h-[540px] overflow-y-auto pr-1">
              {auditLogs.map((log) => (
                <div
                  key={log.id}
                  className="p-3.5 rounded-2xl bg-cream border border-espresso/10 space-y-1"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-terracotta-dark">
                      {log.action.replace(/_/g, " ")}
                    </span>
                    <span className="text-[11px] text-clay">
                      {new Date(log.created_at).toLocaleString()}
                    </span>
                  </div>
                  <p className="text-xs text-espresso">{log.details}</p>
                  <p className="text-[11px] text-clay">By {log.admin_email}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
