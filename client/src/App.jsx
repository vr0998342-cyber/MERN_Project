import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { ClubProvider } from "./context/ClubContext";
import ProtectedRoute from "./components/ProtectedRoute";
import CustomerLayout from "./layouts/CustomerLayout";
import AdminLayout from "./layouts/AdminLayout";

// Auth Pages
import LoginPage from "./pages/LoginPage";
import RegisterPage from "./pages/RegisterPage";

// Authenticated Customer Pages
import HomePage from "./pages/HomePage";
import BookingFlowPage from "./pages/BookingFlowPage";
import CheckoutPage from "./pages/CheckoutPage";
import BookingConfirmationPage from "./pages/BookingConfirmationPage";
import CustomerDashboardPage from "./pages/CustomerDashboardPage";

// Single-Owner Admin Portal Pages
import AdminOverviewPage from "./pages/admin/AdminOverviewPage";
import AdminSportsPage from "./pages/admin/AdminSportsPage";
import AdminCourtsPage from "./pages/admin/AdminCourtsPage";
import AdminSlotsPage from "./pages/admin/AdminSlotsPage";
import AdminBookingsPage from "./pages/admin/AdminBookingsPage";
import AdminCustomersPage from "./pages/admin/AdminCustomersPage";
import AdminPaymentsPage from "./pages/admin/AdminPaymentsPage";
import AdminSettingsPage from "./pages/admin/AdminSettingsPage";

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ClubProvider>
          <Routes>
            {/* Public Auth Entry */}
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />

            {/* Mandatory Authentication for All Customer Website Routes */}
            <Route
              element={
                <ProtectedRoute allowedRoles={["customer"]}>
                  <CustomerLayout />
                </ProtectedRoute>
              }
            >
              <Route path="/" element={<HomePage />} />
              <Route path="/book" element={<BookingFlowPage />} />
              <Route path="/checkout/:bookingId" element={<CheckoutPage />} />
              <Route
                path="/bookings/:id/confirmation"
                element={<BookingConfirmationPage />}
              />
              <Route path="/dashboard" element={<CustomerDashboardPage />} />
            </Route>

            {/* Single-Owner Admin Portal */}
            <Route
              path="/admin"
              element={
                <ProtectedRoute allowedRoles={["owner"]}>
                  <AdminLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<AdminOverviewPage />} />
              <Route path="sports" element={<AdminSportsPage />} />
              <Route path="courts" element={<AdminCourtsPage />} />
              <Route path="slots" element={<AdminSlotsPage />} />
              <Route path="bookings" element={<AdminBookingsPage />} />
              <Route path="customers" element={<AdminCustomersPage />} />
              <Route path="payments" element={<AdminPaymentsPage />} />
              <Route path="settings" element={<AdminSettingsPage />} />
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </ClubProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
