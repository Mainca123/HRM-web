import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Users, UserCheck, UserX, ClipboardList, RefreshCw, ArrowRight } from 'lucide-react';
import { apiClient, extractErrorMessage } from '../../api/client';
import { ApiResponse, EmployeeDetailDto, HrDashboardDto, ManagerDashboardDto } from '../../types/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

interface DeptStatsView {
  scopeName: string;
  totalEmployees: number;
  presentToday: number;
  absentToday: number;
  attendanceRate: number;
  pendingLeaves: number;
  pendingExplains: number;
}

export function UserDepartmentStatsPage() {
  const { user, roleType } = useAuth();
  const { showToast } = useToast();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<DeptStatsView | null>(null);

  const loadStats = useCallback(async () => {
    setLoading(true);
    try {
      let myDeptId: string | undefined;
      if (roleType === 'MANAGER' && user?.employeeId) {
        try {
          const empRes = await apiClient.get<ApiResponse<EmployeeDetailDto>>(`/api/employees/${user.employeeId}`);
          myDeptId = empRes.data.data?.departmentId || undefined;
        } catch {
          // ignore
        }
      }

      try {
        const mgrRes = await apiClient.get<ApiResponse<ManagerDashboardDto>>('/api/dashboard/manager', {
          params: myDeptId ? { departmentId: myDeptId } : undefined,
        });
        if (mgrRes.data.success && mgrRes.data.data) {
          const d = mgrRes.data.data;
          setStats({
            scopeName: d.departmentName || 'Toàn công ty',
            totalEmployees: d.totalDepartmentEmployees,
            presentToday: d.presentToday,
            absentToday: d.absentToday,
            attendanceRate: Math.round(d.attendanceRate),
            pendingLeaves: d.pendingLeaveRequestsCount,
            pendingExplains: d.pendingLateEarlyRequestsCount,
          });
          return;
        }
      } catch (err) {
        if (roleType === 'ADMIN' || roleType === 'HR') {
          const hrRes = await apiClient.get<ApiResponse<HrDashboardDto>>('/api/dashboard/hr');
          if (hrRes.data.success && hrRes.data.data) {
            const h = hrRes.data.data;
            setStats({
              scopeName: `Toàn công ty (${h.totalDepartments} phòng ban)`,
              totalEmployees: h.totalActiveEmployees,
              presentToday: h.presentToday,
              absentToday: h.absentToday,
              attendanceRate: Math.round(h.attendanceRate),
              pendingLeaves: 0,
              pendingExplains: 0,
            });
            return;
          }
        }
        showToast(extractErrorMessage(err, 'Không thể tải thống kê phòng ban.'), 'error');
      }
    } finally {
      setLoading(false);
    }
  }, [roleType, user?.employeeId, showToast]);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900">Thống kê phòng ban</h1>
          <p className="text-sm text-slate-500">
            {stats ? `Phạm vi: ${stats.scopeName}` : 'Tình hình quân số và chuyên cần hôm nay'}
          </p>
        </div>
        <button
          type="button"
          onClick={loadStats}
          disabled={loading}
          className="p-2.5 rounded-xl bg-white border border-slate-200 text-slate-600 hover:bg-slate-100"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {loading ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-500">
          Đang tải thống kê...
        </div>
      ) : !stats ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-500">
          Không có dữ liệu thống kê.
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-2xs">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                <span>Tổng quân số</span>
                <Users className="w-4 h-4 text-blue-600" />
              </div>
              <div className="mt-3 text-3xl font-extrabold text-slate-900">{stats.totalEmployees}</div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-2xs">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                <span>Có mặt hôm nay</span>
                <UserCheck className="w-4 h-4 text-emerald-600" />
              </div>
              <div className="mt-3 text-3xl font-extrabold text-emerald-700">{stats.presentToday}</div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-2xs">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                <span>Vắng mặt</span>
                <UserX className="w-4 h-4 text-rose-600" />
              </div>
              <div className="mt-3 text-3xl font-extrabold text-rose-700">{stats.absentToday}</div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-2xs">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
                <span>Tỷ lệ chuyên cần</span>
                <ClipboardList className="w-4 h-4 text-indigo-600" />
              </div>
              <div className="mt-3 text-3xl font-extrabold text-indigo-700">{stats.attendanceRate}%</div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-2xs flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Đơn từ cần xử lý ({stats.pendingLeaves + stats.pendingExplains})
              </h2>
              <p className="text-sm text-slate-500 mt-1">
                Nghỉ phép chờ duyệt: <strong>{stats.pendingLeaves}</strong> · Giải trình chờ duyệt:{' '}
                <strong>{stats.pendingExplains}</strong>
              </p>
            </div>
            <Link
              to="/portal/approvals"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition-colors"
            >
              <span>Đi tới trang Duyệt đơn</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </>
      )}
    </div>
  );
}
