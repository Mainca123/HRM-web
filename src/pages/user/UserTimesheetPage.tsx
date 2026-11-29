import React, { useEffect, useState, useCallback } from 'react';
import { ChevronLeft, ChevronRight, RefreshCw, CalendarCheck2, Timer, AlertTriangle, Utensils, Palmtree } from 'lucide-react';
import { apiClient } from '../../api/client';
import {
  ApiResponse,
  LeaveBalanceDto,
  MonthlyAttendanceSummaryDto,
  PagedResult,
  TimeInTimeOutDto,
} from '../../types/api';
import { useAuth } from '../../context/AuthContext';

interface TimesheetMetrics {
  workDays: number;
  otNormal: number;
  otNight: number;
  lateMinutes: number;
  earlyMinutes: number;
  mealCount: number;
  source: 'summary' | 'history';
}

export function UserTimesheetPage() {
  const { user, isManager } = useAuth();
  const today = new Date();
  const [month, setMonth] = useState(today.getMonth() + 1);
  const [year, setYear] = useState(today.getFullYear());
  const [loading, setLoading] = useState(true);
  const [leaveBalance, setLeaveBalance] = useState<LeaveBalanceDto | null>(null);
  const [metrics, setMetrics] = useState<TimesheetMetrics>({
    workDays: 0,
    otNormal: 0,
    otNight: 0,
    lateMinutes: 0,
    earlyMinutes: 0,
    mealCount: 0,
    source: 'history',
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      // 1. Load Leave Balance
      if (user?.employeeId) {
        try {
          const balRes = await apiClient.get<ApiResponse<LeaveBalanceDto>>(
            `/api/leave-requests/balance/${user.employeeId}`,
            { params: { year } }
          );
          if (balRes.data.success && balRes.data.data) {
            setLeaveBalance(balRes.data.data);
          }
        } catch {
          // ignore
        }
      }

      // 2. Try monthly-summary for manager/HR/admin, fallback to my-history for employee
      let loadedFromSummary = false;
      if (isManager) {
        try {
          const sumRes = await apiClient.get<ApiResponse<PagedResult<MonthlyAttendanceSummaryDto>>>(
            '/api/attendance/monthly-summary',
            {
              params: {
                pageIndex: 1,
                pageSize: 20,
                month,
                year,
                search: user?.employeeCode || undefined,
              },
            }
          );
          const items = sumRes.data.data?.items || [];
          const mine = items.find((i) => i.employeeId === user?.employeeId) || items[0];
          if (mine) {
            setMetrics({
              workDays: mine.totalWorkDays || 0,
              otNormal: mine.totalOvertimeNormal || 0,
              otNight: mine.totalOvertimeNormalNight || 0,
              lateMinutes: Math.round(mine.totalLateMinutes || 0),
              earlyMinutes: Math.round(mine.totalEarlyMinutes || 0),
              mealCount: Math.round(mine.totalMealAllowance || 0),
              source: 'summary',
            });
            loadedFromSummary = true;
          }
        } catch {
          // fallback below
        }
      }

      if (!loadedFromSummary) {
        const histRes = await apiClient.get<ApiResponse<TimeInTimeOutDto[]>>('/api/attendance/my-history', {
          params: { month, year },
        });
        const list = histRes.data.data || [];
        const workDays = list.filter((r) => Boolean(r.timeIn) && Boolean(r.timeOut)).length;
        const lateMinutes = list.reduce((sum, r) => sum + (r.lateMinutes || 0), 0);
        const earlyMinutes = list.reduce((sum, r) => sum + (r.earlyMinutes || 0), 0);
        setMetrics({
          workDays,
          otNormal: 0,
          otNight: 0,
          lateMinutes,
          earlyMinutes,
          mealCount: 0,
          source: 'history',
        });
      }
    } finally {
      setLoading(false);
    }
  }, [month, year, user?.employeeId, user?.employeeCode, isManager]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const progressRate = Math.min(100, Math.max(0, Math.round((metrics.workDays / 22) * 100)));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900">Bảng công tháng</h1>
          <p className="text-sm text-slate-500">Tổng hợp ngày công, tăng ca, đi muộn và số dư phép năm</p>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex items-center bg-white border border-slate-200 rounded-xl p-1 shadow-2xs">
            <button
              type="button"
              onClick={() => {
                if (month > 1) setMonth((m) => m - 1);
                else {
                  setMonth(12);
                  setYear((y) => y - 1);
                }
              }}
              className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-600"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <div className="px-3 text-sm font-bold text-slate-800 min-w-[120px] text-center">
              Tháng {month}/{year}
            </div>
            <button
              type="button"
              onClick={() => {
                if (month < 12) setMonth((m) => m + 1);
                else {
                  setMonth(1);
                  setYear((y) => y + 1);
                }
              }}
              className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-600"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
          <button
            type="button"
            onClick={loadData}
            disabled={loading}
            className="p-2.5 rounded-xl bg-white border border-slate-200 text-slate-600 hover:bg-slate-100"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Main Work Days Progress Card */}
      <div className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-2xs">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <CalendarCheck2 className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-semibold text-slate-500">Ngày công thực tế</div>
              <div className="text-2xl font-extrabold text-slate-900 mt-0.5">
                {metrics.workDays} <span className="text-sm font-semibold text-slate-400">/ 22 công chuẩn</span>
              </div>
            </div>
          </div>
          <span className="px-3 py-1.5 rounded-full bg-blue-50 text-blue-700 font-bold text-sm">
            {progressRate}%
          </span>
        </div>

        <div className="mt-4 h-3 rounded-full bg-slate-100 overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-blue-600 to-indigo-600 transition-all duration-500"
            style={{ width: `${progressRate}%` }}
          />
        </div>

        {metrics.source === 'history' && (
          <p className="mt-3 text-xs text-slate-400">
            * Số liệu công được tổng hợp tự động từ lịch sử quẹt thẻ cá nhân trong tháng.
          </p>
        )}
      </div>

      {/* Detail Metrics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-2xs">
          <div className="flex items-center gap-2.5 text-violet-600 font-semibold text-xs mb-3">
            <Timer className="w-4 h-4" />
            <span>Tăng ca (OT)</span>
          </div>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-slate-500">OT ngày thường</span>
              <span className="font-bold text-slate-900">{metrics.otNormal} giờ</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">OT đêm</span>
              <span className="font-bold text-slate-900">{metrics.otNight} giờ</span>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-2xs">
          <div className="flex items-center gap-2.5 text-amber-600 font-semibold text-xs mb-3">
            <AlertTriangle className="w-4 h-4" />
            <span>Chuyên cần</span>
          </div>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-slate-500">Tổng đi muộn</span>
              <span className="font-bold text-slate-900">{metrics.lateMinutes} phút</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Tổng về sớm</span>
              <span className="font-bold text-slate-900">{metrics.earlyMinutes} phút</span>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-2xs">
          <div className="flex items-center gap-2.5 text-emerald-600 font-semibold text-xs mb-3">
            <Palmtree className="w-4 h-4" />
            <span>Phép năm & Ăn ca</span>
          </div>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-slate-500">Phép đã dùng</span>
              <span className="font-bold text-slate-900">{leaveBalance?.usedDays ?? 0} ngày</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Phép còn lại</span>
              <span className="font-bold text-emerald-700">{leaveBalance?.remainingDays ?? 0} ngày</span>
            </div>
            <div className="flex justify-between pt-1 border-t border-slate-100">
              <span className="text-slate-500 inline-flex items-center gap-1">
                <Utensils className="w-3.5 h-3.5" /> Suất ăn ca
              </span>
              <span className="font-bold text-slate-900">{metrics.mealCount} suất</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
