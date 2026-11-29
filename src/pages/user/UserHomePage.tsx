import React, { useEffect, useState, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Clock,
  CalendarDays,
  Timer,
  Palmtree,
  AlertCircle,
  FilePlus2,
  FileClock,
  CalendarRange,
  RefreshCw,
  MapPin,
  ChevronRight,
  ClipboardCheck,
  BarChart3,
} from 'lucide-react';
import { apiClient, captureWebLocationNote, extractErrorMessage } from '../../api/client';
import { ApiResponse, EmployeeDashboardDto, TimeInTimeOutDto } from '../../types/api';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { useToast } from '../../context/ToastContext';
import { ConfirmModal } from '../../components/ConfirmModal';
import { formatDateVi, formatTimeOnly, getInitials, getLeaveStatusBadge } from '../../utils/format';
import { getRoleBadge } from '../../utils/roles';

export function UserHomePage() {
  const { user, roleType, isManager } = useAuth();
  const { lang, t } = useLanguage();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [dashboard, setDashboard] = useState<EmployeeDashboardDto | null>(null);
  const [loading, setLoading] = useState(true);
  const [checking, setChecking] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [customNote, setCustomNote] = useState('');
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    try {
      const res = await apiClient.get<ApiResponse<EmployeeDashboardDto>>('/api/dashboard/employee');
      if (res.data.success && res.data.data) {
        setDashboard(res.data.data);
      } else {
        showToast(res.data.message || 'Không thể tải dữ liệu trang chủ.', 'error');
      }
    } catch (err) {
      showToast(extractErrorMessage(err, 'Không thể tải dữ liệu trang chủ.'), 'error');
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const hasCheckedIn = Boolean(dashboard?.todayTimeIn);
  const hasCheckedOut = Boolean(dashboard?.todayTimeOut);

  const timeString = now.toTimeString().slice(0, 8);
  const dateString = now.toLocaleDateString(lang === 'vi' ? 'vi-VN' : 'en-US', {
    weekday: 'long',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });

  const handleCheckInOutClick = () => {
    if (checking) return;
    if (hasCheckedIn && hasCheckedOut) {
      showToast('Bạn đã hoàn thành Check-in và Check-out cho ngày hôm nay.', 'info');
      return;
    }
    setCustomNote('');
    setConfirmOpen(true);
  };

  const executeCheckInOut = async () => {
    setConfirmOpen(false);
    setChecking(true);
    try {
      const gpsNote = await captureWebLocationNote();
      const mergedNote = customNote.trim() ? `${gpsNote} | ${customNote.trim()}` : gpsNote;

      if (!hasCheckedIn) {
        const res = await apiClient.post<ApiResponse<TimeInTimeOutDto>>('/api/attendance/check-in', {
          notes: mergedNote,
        });
        if (res.data.success) {
          showToast(res.data.message || 'Check-in thành công!', 'success');
          await loadDashboard();
        } else {
          showToast(res.data.message || 'Check-in thất bại.', 'error');
        }
      } else {
        const res = await apiClient.post<ApiResponse<TimeInTimeOutDto>>('/api/attendance/check-out', {
          notes: mergedNote,
        });
        if (res.data.success) {
          showToast(res.data.message || 'Check-out thành công!', 'success');
          await loadDashboard();
        } else {
          showToast(res.data.message || 'Check-out thất bại.', 'error');
        }
      }
    } catch (err) {
      showToast(extractErrorMessage(err, 'Thao tác chấm công thất bại.'), 'error');
    } finally {
      setChecking(false);
    }
  };

  const fullName = dashboard?.employeeFullName || user?.fullName || user?.username || 'Nhân viên';
  const empCode = user?.employeeCode || `NV${user?.employeeId ?? ''}`;
  const subtitle =
    roleType === 'EMPLOYEE'
      ? `${empCode} · ${dashboard?.departmentName || 'Nhân viên'}`
      : `${empCode} · ${getRoleBadge(roleType, lang)}`;

  return (
    <div className="space-y-6">
      {/* Header Greeting */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-700 text-white font-bold text-base flex items-center justify-center shadow-md shadow-blue-600/20">
            {getInitials(fullName)}
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
              {t('greeting')}, {fullName}
            </h1>
            <p className="text-sm text-slate-500">{subtitle}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {isManager && (
            <>
              <Link
                to="/portal/approvals"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-50 text-indigo-700 hover:bg-indigo-100 text-xs font-semibold transition-colors"
              >
                <ClipboardCheck className="w-4 h-4" />
                {t('nav_approvals')}
              </Link>
              <Link
                to="/portal/department-stats"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 text-slate-700 hover:bg-slate-200 text-xs font-semibold transition-colors"
              >
                <BarChart3 className="w-4 h-4" />
                {t('nav_dept_stats')}
              </Link>
            </>
          )}
          <button
            type="button"
            onClick={loadDashboard}
            disabled={loading}
            className="p-2.5 rounded-xl bg-white border border-slate-200 text-slate-600 hover:bg-slate-100 transition-colors disabled:opacity-50"
            title="Làm mới"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Hero Check-in / Check-out Card */}
      <div className="rounded-3xl bg-gradient-to-br from-blue-700 via-blue-800 to-indigo-900 text-white p-6 sm:p-7 shadow-xl shadow-blue-900/15 relative overflow-hidden">
        <div className="absolute -right-12 -top-12 w-48 h-48 rounded-full bg-white/10 blur-2xl pointer-events-none" />
        <div className="relative flex flex-col md:flex-row md:items-center md:justify-between gap-6">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 text-xs font-semibold text-blue-100">
              <Clock className="w-3.5 h-3.5" />
              <span>{dashboard?.todayShiftName || 'Ca HC: 08:00 - 17:00'}</span>
            </div>
            <div className="mt-3 text-4xl sm:text-5xl font-extrabold tracking-tight tabular-nums">
              {timeString}
            </div>
            <p className="mt-1 text-sm text-blue-100/90 capitalize">{dateString}</p>

            <div className="mt-5 grid grid-cols-2 gap-3 max-w-xs">
              <div className="rounded-2xl bg-white/10 backdrop-blur-xs px-3.5 py-2.5 border border-white/10">
                <div className="text-[11px] text-blue-200 uppercase font-semibold">Giờ vào</div>
                <div className="text-base font-bold tabular-nums mt-0.5">
                  {formatTimeOnly(dashboard?.todayTimeIn)}
                </div>
              </div>
              <div className="rounded-2xl bg-white/10 backdrop-blur-xs px-3.5 py-2.5 border border-white/10">
                <div className="text-[11px] text-blue-200 uppercase font-semibold">Giờ ra</div>
                <div className="text-base font-bold tabular-nums mt-0.5">
                  {formatTimeOnly(dashboard?.todayTimeOut)}
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-col items-stretch md:items-end gap-2.5 min-w-[240px]">
            <button
              type="button"
              onClick={handleCheckInOutClick}
              disabled={checking || loading}
              className={`w-full md:w-auto px-7 py-4 rounded-2xl font-extrabold text-sm tracking-wide shadow-lg transition-all active:scale-[0.98] disabled:opacity-60 flex items-center justify-center gap-2 ${
                !hasCheckedIn
                  ? 'bg-white text-blue-800 hover:bg-blue-50'
                  : !hasCheckedOut
                  ? 'bg-amber-400 text-slate-950 hover:bg-amber-300'
                  : 'bg-emerald-500 text-white hover:bg-emerald-600'
              }`}
            >
              <MapPin className="w-4 h-4" />
              <span>
                {checking
                  ? 'Đang ghi nhận vị trí...'
                  : !hasCheckedIn
                  ? t('check_in')
                  : !hasCheckedOut
                  ? t('check_out')
                  : t('check_done')}
              </span>
            </button>
            <span className="text-[11px] text-blue-200/80 text-center md:text-right">
              Tự động đính kèm tọa độ GPS trình duyệt (nếu được cấp quyền)
            </span>
          </div>
        </div>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">{t('work_days')}</span>
            <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <CalendarDays className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 text-2xl font-extrabold text-slate-900">
            {dashboard?.workDaysThisMonth ?? 0} <span className="text-sm font-semibold text-slate-400">/ 22</span>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">{t('overtime')}</span>
            <div className="w-8 h-8 rounded-xl bg-violet-50 text-violet-600 flex items-center justify-center">
              <Timer className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 text-2xl font-extrabold text-slate-900">
            {dashboard?.overtimeHoursThisMonth ?? 0} <span className="text-sm font-semibold text-slate-400">giờ</span>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">{t('leave_balance')}</span>
            <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <Palmtree className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 text-2xl font-extrabold text-slate-900">
            {dashboard?.annualLeaveBalance ?? 0} <span className="text-sm font-semibold text-slate-400">ngày</span>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">{t('late_minutes')}</span>
            <div className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
              <AlertCircle className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 text-2xl font-extrabold text-slate-900">
            {dashboard?.lateMinutesThisMonth ?? 0} <span className="text-sm font-semibold text-slate-400">phút</span>
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div>
        <h2 className="text-sm font-bold text-slate-800 mb-3">{t('quick_actions')}</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <button
            type="button"
            onClick={() => navigate('/portal/requests?tab=leave&new=1')}
            className="flex items-center gap-3 p-3.5 sm:p-4 rounded-2xl bg-white border border-slate-200/80 hover:border-blue-300 hover:bg-blue-50/40 transition-all text-left shadow-2xs"
          >
            <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-700 flex items-center justify-center shrink-0">
              <FilePlus2 className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-bold text-slate-900 truncate">Xin nghỉ</div>
              <div className="text-xs text-slate-500 truncate">Đơn nghỉ phép</div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => navigate('/portal/requests?tab=overtime&new=1')}
            className="flex items-center gap-3 p-3.5 sm:p-4 rounded-2xl bg-white border border-slate-200/80 hover:border-violet-300 hover:bg-violet-50/40 transition-all text-left shadow-2xs"
          >
            <div className="w-10 h-10 rounded-xl bg-violet-100 text-violet-700 flex items-center justify-center shrink-0">
              <Timer className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-bold text-slate-900 truncate">Đăng ký OT</div>
              <div className="text-xs text-slate-500 truncate">Làm thêm giờ</div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => navigate('/portal/requests?tab=explain&new=1')}
            className="flex items-center gap-3 p-3.5 sm:p-4 rounded-2xl bg-white border border-slate-200/80 hover:border-amber-300 hover:bg-amber-50/40 transition-all text-left shadow-2xs"
          >
            <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
              <FileClock className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-bold text-slate-900 truncate">Giải trình</div>
              <div className="text-xs text-slate-500 truncate">Muộn / Sớm</div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => navigate('/portal/timesheet')}
            className="flex items-center gap-3 p-3.5 sm:p-4 rounded-2xl bg-white border border-slate-200/80 hover:border-emerald-300 hover:bg-emerald-50/40 transition-all text-left shadow-2xs"
          >
            <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
              <CalendarRange className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-bold text-slate-900 truncate">Bảng công</div>
              <div className="text-xs text-slate-500 truncate">Tổng hợp tháng</div>
            </div>
          </button>
        </div>
      </div>

      {/* Recent Leave Requests */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-900">{t('recent_leaves')}</h2>
          <Link
            to="/portal/requests"
            className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:text-blue-700"
          >
            {t('view_all')}
            <ChevronRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {!dashboard?.recentLeaveRequests?.length ? (
          <div className="p-8 text-center">
            <p className="text-sm text-slate-500">Bạn chưa có đơn xin nghỉ phép nào gần đây.</p>
            <button
              type="button"
              onClick={() => navigate('/portal/requests?tab=leave&new=1')}
              className="mt-3 px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 transition-colors"
            >
              + Tạo đơn xin nghỉ
            </button>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {dashboard.recentLeaveRequests.map((item, idx) => {
              const badge = getLeaveStatusBadge(item.status, lang);
              return (
                <div
                  key={`${item.employeeId}-${item.fromDate}-${item.absenceId}-${idx}`}
                  className="px-5 py-3.5 flex items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-slate-900 truncate">
                      {item.absenceName || item.absenceId}
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5">
                      {formatDateVi(item.fromDate)} → {formatDateVi(item.toDate || item.fromDate)} ·{' '}
                      <span className="font-semibold text-slate-700">{item.unit ?? 1} ngày</span>
                    </div>
                    {item.notes && (
                      <div className="text-xs text-slate-400 mt-0.5 truncate max-w-md">{item.notes}</div>
                    )}
                  </div>
                  <span
                    className={`shrink-0 px-2.5 py-1 rounded-full text-xs font-semibold border ${badge.className}`}
                  >
                    {badge.label}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Confirm Check-in/out Modal */}
      <ConfirmModal
        open={confirmOpen}
        title={!hasCheckedIn ? 'Xác nhận Check-in vào ca' : 'Xác nhận Check-out tan ca'}
        message={
          !hasCheckedIn
            ? `Hệ thống sẽ ghi nhận giờ vào ca lúc ${timeString} kèm vị trí hiện tại của bạn.`
            : `Hệ thống sẽ ghi nhận giờ tan ca lúc ${timeString} kèm vị trí hiện tại của bạn.`
        }
        confirmLabel={!hasCheckedIn ? 'Check-in ngay' : 'Check-out ngay'}
        tone={!hasCheckedIn ? 'primary' : 'warning'}
        onConfirm={executeCheckInOut}
        onClose={() => setConfirmOpen(false)}
      >
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Ghi chú thêm (tùy chọn)
          </label>
          <input
            type="text"
            value={customNote}
            onChange={(e) => setCustomNote(e.target.value)}
            placeholder="VD: Làm việc tại văn phòng / Đi công tác..."
            className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500"
          />
        </div>
      </ConfirmModal>
    </div>
  );
}
