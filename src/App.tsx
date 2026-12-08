import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { AuthProvider, useAuth } from "@/data/AuthProvider";
import { DataProvider } from "@/data/DataProvider";
import { dataMode } from "@/data/supabaseClient";
import { ToastProvider } from "@/components/ui/toast";
import { AppShell } from "@/components/layout/AppShell";
import { LoginPage } from "@/pages/LoginPage";
import { ForgotPasswordPage } from "@/pages/ForgotPasswordPage";
import { ResetPasswordPage } from "@/pages/ResetPasswordPage";
import { SetupRequiredPage } from "@/pages/SetupRequiredPage";
import { DashboardPage } from "@/pages/DashboardPage";
import { RoomsPage } from "@/pages/RoomsPage";
import { TenantsPage } from "@/pages/TenantsPage";
import { TenantProfilePage } from "@/pages/TenantProfilePage";
import { PaymentsPage } from "@/pages/PaymentsPage";
import { ReportsPage } from "@/pages/ReportsPage";
import { SettingsPage } from "@/pages/SettingsPage";
import { NotFoundPage } from "@/pages/NotFoundPage";

function ProtectedRoute() {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-pale">
        <div className="flex flex-col items-center gap-3 text-muted">
          <span className="h-9 w-9 animate-spin rounded-full border-[3px] border-royal/30 border-t-royal" />
          <p className="text-sm">Checking your session…</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  return (
    <DataProvider>
      <AppShell />
    </DataProvider>
  );
}

export function App() {
  // Without database settings (and without the sample-data flag) there is no
  // account to sign in with, so explain how to connect Supabase instead.
  if (dataMode === "unconfigured") {
    return <SetupRequiredPage />;
  }

  return (
    <BrowserRouter>
      <AuthProvider>
        <ToastProvider>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/reset-password" element={<ResetPasswordPage />} />
            <Route element={<ProtectedRoute />}>
              <Route path="/" element={<DashboardPage />} />
              <Route path="/rooms" element={<RoomsPage />} />
              <Route path="/tenants" element={<TenantsPage />} />
              <Route path="/tenants/:tenantId" element={<TenantProfilePage />} />
              <Route path="/payments" element={<PaymentsPage />} />
              <Route path="/reports" element={<ReportsPage />} />
              <Route path="/settings" element={<SettingsPage />} />
              <Route path="*" element={<NotFoundPage />} />
            </Route>
          </Routes>
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
