import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { LanguageProvider } from './context/LanguageContext';
import { ToastProvider } from './context/ToastContext';
import { AdminLayout } from './components/AdminLayout';
import { UserLayout } from './components/UserLayout';
import { LoginPage } from './pages/LoginPage';
import { DashboardPage } from './pages/DashboardPage';
import { OrgChartPage } from './pages/OrgChartPage';
import { EmployeesPage } from './pages/EmployeesPage';
import { UsersPage } from './pages/UsersPage';
import { AttendancePage } from './pages/AttendancePage';
import { ApprovalsPage } from './pages/ApprovalsPage';
import { ReportsPage } from './pages/ReportsPage';
import { CatalogsPage } from './pages/CatalogsPage';
import { UserHomePage } from './pages/user/UserHomePage';
import { UserHistoryPage } from './pages/user/UserHistoryPage';
import { UserTimesheetPage } from './pages/user/UserTimesheetPage';
import { UserRequestsPage } from './pages/user/UserRequestsPage';
import { UserApprovalsPage } from './pages/user/UserApprovalsPage';
import { UserDepartmentStatsPage } from './pages/user/UserDepartmentStatsPage';
import { UserProfilePage } from './pages/user/UserProfilePage';

function SessionLoader() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-500">
      Đang kiểm tra phiên đăng nhập...
    </div>
  );
}

function RoleHomeRedirect() {
  const { token, isAdmin, isLoading } = useAuth();
  if (isLoading) return <SessionLoader />;
  if (!token) return <Navigate to="/login" replace />;
  return <Navigate to={isAdmin ? '/admin' : '/portal'} replace />;
}

function AdminRoute({ children }: { children: React.ReactNode }) {
  const { token, isAdmin, isLoading } = useAuth();
  if (isLoading) return <SessionLoader />;
  if (!token) return <Navigate to="/login" replace />;
  if (!isAdmin) return <Navigate to="/portal" replace />;
  return <>{children}</>;
}

function AuthRoute({ children }: { children: React.ReactNode }) {
  const { token, isLoading } = useAuth();
  if (isLoading) return <SessionLoader />;
  if (!token) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

function ManagerRoute({ children }: { children: React.ReactNode }) {
  const { isManager } = useAuth();
  if (!isManager) return <Navigate to="/portal" replace />;
  return <>{children}</>;
}

export default function App() {
  return (
    <LanguageProvider>
      <ToastProvider>
        <AuthProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/login" element={<LoginPage />} />
              <Route path="/" element={<RoleHomeRedirect />} />

              {/* Admin / HR Console */}
              <Route
                path="/admin"
                element={
                  <AdminRoute>
                    <AdminLayout />
                  </AdminRoute>
                }
              >
                <Route index element={<DashboardPage />} />
                <Route path="org-chart" element={<OrgChartPage />} />
                <Route path="employees" element={<EmployeesPage />} />
                <Route path="users" element={<UsersPage />} />
                <Route path="attendance" element={<AttendancePage />} />
                <Route path="approvals" element={<ApprovalsPage />} />
                <Route path="reports" element={<ReportsPage />} />
                <Route path="catalogs" element={<CatalogsPage />} />
              </Route>

              {/* Employee / Manager Self-Service Portal */}
              <Route
                path="/portal"
                element={
                  <AuthRoute>
                    <UserLayout />
                  </AuthRoute>
                }
              >
                <Route index element={<UserHomePage />} />
                <Route path="history" element={<UserHistoryPage />} />
                <Route path="timesheet" element={<UserTimesheetPage />} />
                <Route path="requests" element={<UserRequestsPage />} />
                <Route path="profile" element={<UserProfilePage />} />
                <Route
                  path="approvals"
                  element={
                    <ManagerRoute>
                      <UserApprovalsPage />
                    </ManagerRoute>
                  }
                />
                <Route
                  path="department-stats"
                  element={
                    <ManagerRoute>
                      <UserDepartmentStatsPage />
                    </ManagerRoute>
                  }
                />
              </Route>

              {/* Legacy Admin bookmarks redirect cleanly */}
              <Route path="/org-chart" element={<Navigate to="/admin/org-chart" replace />} />
              <Route path="/employees" element={<Navigate to="/admin/employees" replace />} />
              <Route path="/users" element={<Navigate to="/admin/users" replace />} />
              <Route path="/attendance" element={<Navigate to="/admin/attendance" replace />} />
              <Route path="/approvals" element={<Navigate to="/admin/approvals" replace />} />
              <Route path="/reports" element={<Navigate to="/admin/reports" replace />} />
              <Route path="/catalogs" element={<Navigate to="/admin/catalogs" replace />} />

              <Route path="*" element={<RoleHomeRedirect />} />
            </Routes>
          </BrowserRouter>
        </AuthProvider>
      </ToastProvider>
    </LanguageProvider>
  );
}
