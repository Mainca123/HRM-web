import React from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Home,
  History,
  FileText,
  User,
  CalendarRange,
  ClipboardCheck,
  BarChart3,
  LogOut,
  Clock,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { getInitials } from '../utils/format';
import { getRoleBadge } from '../utils/roles';

export function UserLayout() {
  const { user, roleType, isAdmin, isManager, logout } = useAuth();
  const { lang, t } = useLanguage();
  const navigate = useNavigate();

  const mainNavItems = [
    { to: '/portal', label: t('nav_home'), icon: Home, end: true },
    { to: '/portal/history', label: t('nav_history'), icon: History },
    { to: '/portal/timesheet', label: t('nav_timesheet'), icon: CalendarRange },
    { to: '/portal/requests', label: t('nav_requests'), icon: FileText },
    { to: '/portal/profile', label: t('nav_profile'), icon: User },
  ];

  const managerNavItems = [
    { to: '/portal/approvals', label: t('nav_approvals'), icon: ClipboardCheck },
    { to: '/portal/department-stats', label: t('nav_dept_stats'), icon: BarChart3 },
  ];

  const mobileTabs = [
    { to: '/portal', label: t('nav_home'), icon: Home, end: true },
    { to: '/portal/history', label: t('nav_history'), icon: History },
    { to: '/portal/requests', label: t('nav_requests'), icon: FileText },
    { to: '/portal/profile', label: t('nav_profile'), icon: User },
  ];

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-white border-r border-slate-200/80 z-30">
        <div className="h-16 px-5 flex items-center gap-3 border-b border-slate-100">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-700 text-white flex items-center justify-center shadow-sm">
            <Clock className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="text-sm font-extrabold text-slate-900 tracking-tight truncate">HRM Portal</div>
            <div className="text-[11px] font-medium text-slate-500 truncate">
              {lang === 'vi' ? 'Cổng Nhân viên' : 'Employee Self-Service'}
            </div>
          </div>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          <div className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            {lang === 'vi' ? 'Cá nhân' : 'Personal'}
          </div>
          {mainNavItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                    isActive
                      ? 'bg-blue-50 text-blue-700 shadow-2xs'
                      : 'text-slate-600 hover:bg-slate-100/80 hover:text-slate-900'
                  }`
                }
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}

          {isManager && (
            <>
              <div className="px-3 pt-4 pb-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                {lang === 'vi' ? 'Quản lý' : 'Management'}
              </div>
              {managerNavItems.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    className={({ isActive }) =>
                      `flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-semibold transition-all ${
                        isActive
                          ? 'bg-indigo-50 text-indigo-700 shadow-2xs'
                          : 'text-slate-600 hover:bg-slate-100/80 hover:text-slate-900'
                      }`
                    }
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </>
          )}

          {isAdmin && (
            <div className="pt-4">
              <button
                type="button"
                onClick={() => navigate('/admin')}
                className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-bold bg-slate-900 text-white hover:bg-slate-800 transition-colors"
              >
                <ShieldCheck className="w-4 h-4 text-blue-400 shrink-0" />
                <span>{lang === 'vi' ? 'Chuyển sang Quản trị (Admin)' : 'Switch to Admin Console'}</span>
              </button>
            </div>
          )}
        </nav>

        <div className="p-3 border-t border-slate-100">
          <div className="flex items-center gap-3 px-2 py-2 rounded-xl bg-slate-50">
            <div className="w-9 h-9 rounded-full bg-blue-600 text-white font-bold text-xs flex items-center justify-center shrink-0">
              {getInitials(user?.fullName || user?.username)}
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-xs font-bold text-slate-900 truncate">
                {user?.fullName || user?.username}
              </div>
              <div className="text-[11px] text-slate-500 truncate">
                {user?.employeeCode || `NV${user?.employeeId ?? ''}`} · {getRoleBadge(roleType, lang)}
              </div>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              title={t('logout')}
              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main content */}
      <div className="flex-1 lg:pl-64 flex flex-col min-h-screen">
        {/* Mobile top bar */}
        <header className="lg:hidden sticky top-0 z-20 h-14 bg-white/95 backdrop-blur-md border-b border-slate-200/80 px-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-600 to-indigo-700 text-white flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </div>
            <div>
              <div className="text-sm font-extrabold text-slate-900 leading-tight">HRM Portal</div>
              <div className="text-[11px] text-slate-500 leading-tight">
                {user?.employeeCode || user?.username} · {getRoleBadge(roleType, lang)}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            {isAdmin && (
              <NavLink
                to="/admin"
                className="px-2.5 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold flex items-center gap-1"
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                Admin
              </NavLink>
            )}
            {isManager && !isAdmin && (
              <NavLink
                to="/portal/approvals"
                className="px-2.5 py-1.5 rounded-lg bg-indigo-50 text-indigo-700 text-xs font-semibold flex items-center gap-1"
              >
                <ClipboardCheck className="w-3.5 h-3.5" />
                {t('nav_approvals')}
              </NavLink>
            )}
          </div>
        </header>

        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-5 pb-24 lg:pb-8">
          <Outlet />
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-md border-t border-slate-200 px-2 py-1.5">
        <div className="grid grid-cols-4 gap-1 max-w-md mx-auto">
          {mobileTabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <NavLink
                key={tab.to}
                to={tab.to}
                end={tab.end}
                className={({ isActive }) =>
                  `flex flex-col items-center justify-center py-1.5 rounded-xl text-[11px] font-semibold transition-colors ${
                    isActive ? 'text-blue-600 bg-blue-50/80' : 'text-slate-500 hover:text-slate-800'
                  }`
                }
              >
                <Icon className="w-5 h-5 mb-0.5" />
                <span>{tab.label}</span>
              </NavLink>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
