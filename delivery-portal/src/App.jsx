import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { ToastProvider } from "./context/ToastContext";
import { AuthProvider, useAuth } from "./context/AuthContext";
import ToastContainer from "./components/ToastContainer";
import DeliveryLayout from "./components/DeliveryLayout";
import PortalSwitcher from "./components/PortalSwitcher";
import LoadingSpinner from "./components/LoadingSpinner";
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";
import DashboardPage from "./pages/DashboardPage";
import AssignmentsPage from "./pages/AssignmentsPage";
import ActiveDeliveryPage from "./pages/ActiveDeliveryPage";
import HistoryPage from "./pages/HistoryPage";
import EarningsPage from "./pages/EarningsPage";
import ProfilePage from "./pages/ProfilePage";

function ProtectedRoute({ children }) {
  const { isAuthenticated, authLoading } = useAuth();
  if (authLoading) return <LoadingSpinner label="Verifying rider session..." />;
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  return children;
}

const routerBase =
  import.meta.env.BASE_URL === "/" ? "/" : import.meta.env.BASE_URL.replace(/\/+$/, "");

export default function App() {
  return (
    <BrowserRouter basename={routerBase}>
      <ToastProvider>
        <AuthProvider>
          <PortalSwitcher current="delivery" />
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route
              path="/"
              element={
                <ProtectedRoute>
                  <DeliveryLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<DashboardPage />} />
              <Route path="assignments" element={<AssignmentsPage />} />
              <Route path="active" element={<ActiveDeliveryPage />} />
              <Route path="history" element={<HistoryPage />} />
              <Route path="earnings" element={<EarningsPage />} />
              <Route path="profile" element={<ProfilePage />} />
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
          <ToastContainer />
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
