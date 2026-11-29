import React, { useEffect, useState, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Plus,
  RefreshCw,
  Pencil,
  Trash2,
  XCircle,
  Palmtree,
  Timer,
  FileClock,
  X,
  Minus,
} from 'lucide-react';
import { apiClient, extractErrorMessage } from '../../api/client';
import {
  AbsenceTypeDto,
  ApiResponse,
  EmployeeDashboardDto,
  LeaveBalanceDto,
  LeaveRequestDto,
  OvertimeRequestDto,
  OvertimeTypeDto,
  OvertimeTypesResponseDto,
  PagedResult,
  RegisterLateEarlyDto,
} from '../../types/api';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { useToast } from '../../context/ToastContext';
import { ConfirmModal } from '../../components/ConfirmModal';
import { formatDateVi, formatIsoDate, getLeaveStatusBadge, getOvertimeTypeLabel } from '../../utils/format';

type TabKey = 'leave' | 'overtime' | 'explain';
type LeaveSession = 'ALL_DAY' | 'MORNING' | 'AFTERNOON';
type ExplainKind = 'LATE' | 'EARLY' | 'FORGOT';

export function UserRequestsPage() {
  const { user } = useAuth();
  const { lang } = useLanguage();
  const { showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialTab = (searchParams.get('tab') as TabKey) || 'leave';
  const [activeTab, setActiveTab] = useState<TabKey>(
    ['leave', 'overtime', 'explain'].includes(initialTab) ? initialTab : 'leave'
  );

  const [loading, setLoading] = useState(true);
  const [leaveBalance, setLeaveBalance] = useState<LeaveBalanceDto | null>(null);
  const [monthlyOtHours, setMonthlyOtHours] = useState<number>(0);

  const [absenceTypes, setAbsenceTypes] = useState<AbsenceTypeDto[]>([]);
  const [overtimeTypes, setOvertimeTypes] = useState<OvertimeTypeDto[]>([]);

  const [leaveList, setLeaveList] = useState<LeaveRequestDto[]>([]);
  const [otList, setOtList] = useState<OvertimeRequestDto[]>([]);
  const [explainList, setExplainList] = useState<RegisterLateEarlyDto[]>([]);

  // Modals
  const [leaveModalOpen, setLeaveModalOpen] = useState(false);
  const [editingLeave, setEditingLeave] = useState<LeaveRequestDto | null>(null);
  const [leaveForm, setLeaveForm] = useState({
    absenceId: '',
    fromDate: formatIsoDate(new Date()),
    toDate: formatIsoDate(new Date()),
    session: 'ALL_DAY' as LeaveSession,
    notes: '',
  });

  const [otModalOpen, setOtModalOpen] = useState(false);
  const [editingOt, setEditingOt] = useState<OvertimeRequestDto | null>(null);
  const [otForm, setOtForm] = useState({
    fromDate: formatIsoDate(new Date()),
    type: 3,
    hours: 2.0,
  });

  const [explainModalOpen, setExplainModalOpen] = useState(false);
  const [explainForm, setExplainForm] = useState({
    fromDate: formatIsoDate(new Date()),
    kind: 'LATE' as ExplainKind,
    minutes: 30,
    reason: '',
  });

  const [submitting, setSubmitting] = useState(false);
  const [confirmState, setConfirmState] = useState<{
    open: boolean;
    title: string;
    message: string;
    confirmLabel: string;
    tone: 'primary' | 'danger';
    action: (() => Promise<void>) | null;
  }>({
    open: false,
    title: '',
    message: '',
    confirmLabel: 'Xác nhận',
    tone: 'danger',
    action: null,
  });

  const loadAllData = useCallback(async () => {
    setLoading(true);
    try {
      const empId = user?.employeeId || undefined;
      const [leaveRes, otRes, expRes, absRes, otTypeRes, dashRes] = await Promise.allSettled([
        apiClient.get<ApiResponse<PagedResult<LeaveRequestDto>>>('/api/leave-requests', {
          params: { pageIndex: 1, pageSize: 50, employeeId: empId },
        }),
        apiClient.get<ApiResponse<PagedResult<OvertimeRequestDto>>>('/api/overtime/requests', {
          params: { pageIndex: 1, pageSize: 50, employeeId: empId },
        }),
        apiClient.get<ApiResponse<PagedResult<RegisterLateEarlyDto>>>('/api/attendance/explain-late-early', {
          params: { pageIndex: 1, pageSize: 50, employeeId: empId },
        }),
        apiClient.get<ApiResponse<AbsenceTypeDto[]>>('/api/absence-types'),
        apiClient.get<ApiResponse<OvertimeTypesResponseDto>>('/api/overtime/types'),
        apiClient.get<ApiResponse<EmployeeDashboardDto>>('/api/dashboard/employee'),
      ]);

      if (leaveRes.status === 'fulfilled' && leaveRes.value.data.success) {
        const items = leaveRes.value.data.data?.items || [];
        setLeaveList(empId ? items.filter((i) => i.employeeId === empId) : items);
      }
      if (otRes.status === 'fulfilled' && otRes.value.data.success) {
        const items = otRes.value.data.data?.items || [];
        setOtList(empId ? items.filter((i) => i.employeeId === empId) : items);
      }
      if (expRes.status === 'fulfilled' && expRes.value.data.success) {
        const items = expRes.value.data.data?.items || [];
        setExplainList(empId ? items.filter((i) => i.employeeId === empId) : items);
      }
      if (absRes.status === 'fulfilled' && absRes.value.data.success) {
        setAbsenceTypes(absRes.value.data.data || []);
      }
      if (otTypeRes.status === 'fulfilled' && otTypeRes.value.data.success) {
        setOvertimeTypes(otTypeRes.value.data.data?.types || []);
      }
      if (dashRes.status === 'fulfilled' && dashRes.value.data.success && dashRes.value.data.data) {
        setMonthlyOtHours(dashRes.value.data.data.overtimeHoursThisMonth || 0);
      }

      if (empId) {
        try {
          const balRes = await apiClient.get<ApiResponse<LeaveBalanceDto>>(
            `/api/leave-requests/balance/${empId}`
          );
          if (balRes.data.success && balRes.data.data) {
            setLeaveBalance(balRes.data.data);
          }
        } catch {
          // ignore
        }
      }
    } finally {
      setLoading(false);
    }
  }, [user?.employeeId]);

  useEffect(() => {
    loadAllData();
  }, [loadAllData]);

  // Open create modal automatically if navigated with ?new=1
  useEffect(() => {
    if (searchParams.get('new') === '1') {
      const tab = (searchParams.get('tab') as TabKey) || activeTab;
      if (tab === 'leave') openCreateLeave();
      else if (tab === 'overtime') openCreateOt();
      else if (tab === 'explain') openCreateExplain();
      setSearchParams({ tab }, { replace: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  // ---- LEAVE LOGIC ----
  const calcLeaveDays = (fromStr: string, toStr: string, session: LeaveSession): number => {
    const d1 = new Date(fromStr);
    const d2 = new Date(toStr);
    if (Number.isNaN(d1.getTime()) || Number.isNaN(d2.getTime())) return session === 'ALL_DAY' ? 1 : 0.5;
    const diff = Math.floor((d2.getTime() - d1.getTime()) / (1000 * 60 * 60 * 24)) + 1;
    const span = Math.max(1, diff);
    return session === 'ALL_DAY' ? span : span * 0.5;
  };

  const openCreateLeave = () => {
    const todayIso = formatIsoDate(new Date());
    setEditingLeave(null);
    setLeaveForm({
      absenceId: absenceTypes[0]?.id || '',
      fromDate: todayIso,
      toDate: todayIso,
      session: 'ALL_DAY',
      notes: '',
    });
    setLeaveModalOpen(true);
  };

  const openEditLeave = (item: LeaveRequestDto) => {
    let session: LeaveSession = 'ALL_DAY';
    let cleanNotes = item.notes || '';
    if (cleanNotes.startsWith('[Nghỉ sáng]')) {
      session = 'MORNING';
      cleanNotes = cleanNotes.replace('[Nghỉ sáng]', '').trim();
    } else if (cleanNotes.startsWith('[Nghỉ chiều]')) {
      session = 'AFTERNOON';
      cleanNotes = cleanNotes.replace('[Nghỉ chiều]', '').trim();
    }
    setEditingLeave(item);
    setLeaveForm({
      absenceId: item.absenceId,
      fromDate: item.fromDate.slice(0, 10),
      toDate: (item.toDate || item.fromDate).slice(0, 10),
      session,
      notes: cleanNotes,
    });
    setLeaveModalOpen(true);
  };

  const submitLeave = async (e: React.FormEvent) => {
    e.preventDefault();
    const chosenAbsenceId = leaveForm.absenceId || absenceTypes[0]?.id;
    if (!chosenAbsenceId) {
      showToast('Vui lòng chọn loại nghỉ phép.', 'error');
      return;
    }
    const unit = calcLeaveDays(leaveForm.fromDate, leaveForm.toDate, leaveForm.session);
    const trimmed = leaveForm.notes.trim();
    const finalNotes =
      leaveForm.session === 'MORNING'
        ? trimmed
          ? `[Nghỉ sáng] ${trimmed}`
          : '[Nghỉ sáng]'
        : leaveForm.session === 'AFTERNOON'
        ? trimmed
          ? `[Nghỉ chiều] ${trimmed}`
          : '[Nghỉ chiều]'
        : trimmed || null;

    setSubmitting(true);
    try {
      if (editingLeave) {
        const res = await apiClient.put<ApiResponse<LeaveRequestDto>>('/api/leave-requests', {
          employeeId: editingLeave.employeeId,
          fromDate: editingLeave.fromDate.slice(0, 10),
          absenceId: editingLeave.absenceId,
          toDate: leaveForm.toDate,
          unit,
          notes: finalNotes,
        });
        if (res.data.success) {
          showToast('Cập nhật đơn nghỉ phép thành công!', 'success');
          setLeaveModalOpen(false);
          await loadAllData();
        } else {
          showToast(res.data.message || 'Cập nhật thất bại.', 'error');
        }
      } else {
        const res = await apiClient.post<ApiResponse<LeaveRequestDto>>('/api/leave-requests', {
          absenceId: chosenAbsenceId,
          fromDate: leaveForm.fromDate,
          toDate: leaveForm.toDate,
          unit,
          notes: finalNotes,
        });
        if (res.data.success) {
          showToast('Gửi đơn xin nghỉ phép thành công!', 'success');
          setLeaveModalOpen(false);
          await loadAllData();
        } else {
          showToast(res.data.message || 'Gửi đơn thất bại.', 'error');
        }
      }
    } catch (err) {
      showToast(extractErrorMessage(err, 'Không thể lưu đơn nghỉ phép.'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const askCancelLeave = (item: LeaveRequestDto) => {
    setConfirmState({
      open: true,
      title: 'Xác nhận hủy đơn nghỉ phép',
      message: `Bạn có chắc chắn muốn hủy đơn ${item.absenceName || item.absenceId} ngày ${formatDateVi(
        item.fromDate
      )} không?`,
      confirmLabel: 'Hủy đơn',
      tone: 'danger',
      action: async () => {
        const res = await apiClient.post<ApiResponse<LeaveRequestDto>>('/api/leave-requests/cancel', {
          employeeId: item.employeeId,
          fromDate: item.fromDate.slice(0, 10),
          absenceId: item.absenceId,
        });
        if (res.data.success) {
          showToast('Đã hủy đơn nghỉ phép.', 'success');
          await loadAllData();
        } else {
          showToast(res.data.message || 'Hủy đơn thất bại.', 'error');
        }
      },
    });
  };

  // ---- OVERTIME LOGIC ----
  const openCreateOt = () => {
    setEditingOt(null);
    setOtForm({
      fromDate: formatIsoDate(new Date()),
      type: overtimeTypes[0]?.type ?? 3,
      hours: 2.0,
    });
    setOtModalOpen(true);
  };

  const openEditOt = (item: OvertimeRequestDto) => {
    setEditingOt(item);
    setOtForm({
      fromDate: item.fromDate.slice(0, 10),
      type: item.type,
      hours: Math.min(12, Math.max(0.5, item.value || 1.0)),
    });
    setOtModalOpen(true);
  };

  const submitOt = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (editingOt) {
        const res = await apiClient.put<ApiResponse<OvertimeRequestDto>>('/api/overtime/requests', {
          employeeId: editingOt.employeeId,
          fromDate: editingOt.fromDate.slice(0, 10),
          type: editingOt.type,
          value: otForm.hours,
        });
        if (res.data.success) {
          showToast('Cập nhật đơn tăng ca thành công!', 'success');
          setOtModalOpen(false);
          await loadAllData();
        } else {
          showToast(res.data.message || 'Cập nhật thất bại.', 'error');
        }
      } else {
        const res = await apiClient.post<ApiResponse<OvertimeRequestDto>>('/api/overtime/requests', {
          fromDate: otForm.fromDate,
          toDate: otForm.fromDate,
          type: otForm.type,
          value: otForm.hours,
        });
        if (res.data.success) {
          showToast('Đăng ký làm thêm giờ thành công!', 'success');
          setOtModalOpen(false);
          await loadAllData();
        } else {
          showToast(res.data.message || 'Đăng ký thất bại.', 'error');
        }
      }
    } catch (err) {
      showToast(extractErrorMessage(err, 'Không thể lưu đơn tăng ca.'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const askDeleteOt = (item: OvertimeRequestDto) => {
    setConfirmState({
      open: true,
      title: 'Xác nhận xóa đơn tăng ca',
      message: `Bạn có chắc chắn muốn xóa đơn OT${item.type} ngày ${formatDateVi(item.fromDate)} (${item.value} giờ)?`,
      confirmLabel: 'Xóa đơn',
      tone: 'danger',
      action: async () => {
        const res = await apiClient.delete<ApiResponse<boolean>>('/api/overtime/requests', {
          params: {
            employeeId: item.employeeId,
            fromDate: item.fromDate.slice(0, 10),
            type: item.type,
          },
        });
        if (res.data.success) {
          showToast('Đã xóa đơn tăng ca.', 'success');
          await loadAllData();
        } else {
          showToast(res.data.message || 'Xóa đơn thất bại.', 'error');
        }
      },
    });
  };

  // ---- EXPLANATION LOGIC ----
  const openCreateExplain = () => {
    setExplainForm({
      fromDate: formatIsoDate(new Date()),
      kind: 'LATE',
      minutes: 30,
      reason: '',
    });
    setExplainModalOpen(true);
  };

  const submitExplain = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!explainForm.reason.trim()) {
      showToast('Vui lòng nhập lý do giải trình chi tiết.', 'error');
      return;
    }
    const isEarly = explainForm.kind === 'EARLY';
    const isForgot = explainForm.kind === 'FORGOT';
    const finalReason = isForgot ? `[Quên quẹt thẻ] ${explainForm.reason.trim()}` : explainForm.reason.trim();
    const minutes = Math.min(480, Math.max(1, Number(explainForm.minutes) || 15));

    setSubmitting(true);
    try {
      const res = await apiClient.post<ApiResponse<RegisterLateEarlyDto>>('/api/attendance/explain-late-early', {
        fromDate: explainForm.fromDate,
        type: isEarly,
        value: minutes,
        reason: finalReason,
      });
      if (res.data.success) {
        showToast('Gửi đơn giải trình thành công!', 'success');
        setExplainModalOpen(false);
        await loadAllData();
      } else {
        showToast(res.data.message || 'Gửi giải trình thất bại.', 'error');
      }
    } catch (err) {
      showToast(extractErrorMessage(err, 'Không thể gửi đơn giải trình.'), 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const askDeleteExplain = (item: RegisterLateEarlyDto) => {
    setConfirmState({
      open: true,
      title: 'Xác nhận xóa đơn giải trình',
      message: `Bạn có muốn xóa đơn giải trình ngày ${formatDateVi(item.fromDate)} để tạo lại không?`,
      confirmLabel: 'Xóa đơn',
      tone: 'danger',
      action: async () => {
        const res = await apiClient.delete<ApiResponse<boolean>>('/api/attendance/explain-late-early', {
          params: {
            employeeId: item.employeeId,
            fromDate: item.fromDate.slice(0, 10),
            type: item.type,
          },
        });
        if (res.data.success) {
          showToast('Đã xóa đơn giải trình.', 'success');
          await loadAllData();
        } else {
          showToast(res.data.message || 'Xóa đơn thất bại.', 'error');
        }
      },
    });
  };

  const handleConfirmAction = async () => {
    if (!confirmState.action) return;
    setSubmitting(true);
    try {
      await confirmState.action();
    } catch (err) {
      showToast(extractErrorMessage(err, 'Thao tác thất bại.'), 'error');
    } finally {
      setSubmitting(false);
      setConfirmState((prev) => ({ ...prev, open: false, action: null }));
    }
  };

  const calculatedDays = calcLeaveDays(leaveForm.fromDate, leaveForm.toDate, leaveForm.session);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900">Quản lý Đơn từ</h1>
          <p className="text-sm text-slate-500">Nghỉ phép, đăng ký tăng ca (OT) và giải trình chấm công</p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              if (activeTab === 'leave') openCreateLeave();
              else if (activeTab === 'overtime') openCreateOt();
              else openCreateExplain();
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-sm transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>
              {activeTab === 'leave'
                ? 'Tạo đơn nghỉ'
                : activeTab === 'overtime'
                ? 'Đăng ký OT'
                : 'Tạo giải trình'}
            </span>
          </button>
          <button
            type="button"
            onClick={loadAllData}
            disabled={loading}
            className="p-2.5 rounded-xl bg-white border border-slate-200 text-slate-600 hover:bg-slate-100"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            { key: 'leave', label: `Nghỉ phép (${leaveList.length})`, icon: Palmtree },
            { key: 'overtime', label: `Tăng ca OT (${otList.length})`, icon: Timer },
            { key: 'explain', label: `Giải trình (${explainList.length})`, icon: FileClock },
          ] as { key: TabKey; label: string; icon: React.ComponentType<{ className?: string }> }[]
        ).map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => {
                setActiveTab(tab.key);
                setSearchParams({ tab: tab.key }, { replace: true });
              }}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold border transition-all ${
                activeTab === tab.key
                  ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Leave Balance Banner */}
      {activeTab === 'leave' && leaveBalance && (
        <div className="rounded-2xl bg-gradient-to-r from-emerald-50 to-teal-50 border border-emerald-200/80 p-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center">
              <Palmtree className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-semibold text-emerald-800">Số dư phép năm {leaveBalance.year}</div>
              <div className="text-xl font-extrabold text-emerald-950">
                {leaveBalance.remainingDays} ngày còn lại
              </div>
            </div>
          </div>
          <div className="flex items-center gap-5 text-xs font-semibold text-emerald-900">
            <div>
              Tiêu chuẩn: <span className="font-extrabold">{leaveBalance.totalAllocated}</span>
            </div>
            <div>
              Đã dùng: <span className="font-extrabold">{leaveBalance.usedDays}</span>
            </div>
            <div>
              Chờ duyệt: <span className="font-extrabold">{leaveBalance.pendingDays}</span>
            </div>
          </div>
        </div>
      )}

      {/* OT Monthly Progress Banner */}
      {activeTab === 'overtime' && (
        <div className="rounded-2xl bg-gradient-to-r from-violet-50 to-indigo-50 border border-violet-200/80 p-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-violet-600 text-white flex items-center justify-center">
              <Timer className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-semibold text-violet-800">Tổng giờ tăng ca tháng này</div>
              <div className="text-lg font-extrabold text-violet-950">{monthlyOtHours} / 40 giờ</div>
            </div>
          </div>
          <div className="text-xs text-violet-700 font-medium">Tối đa 12 giờ / ngày · Bước 0.5 giờ</div>
        </div>
      )}

      {/* List Container */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden">
        {loading ? (
          <div className="p-10 text-center text-sm text-slate-500">Đang tải danh sách đơn...</div>
        ) : activeTab === 'leave' ? (
          leaveList.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500">Chưa có đơn xin nghỉ phép nào.</div>
          ) : (
            <div className="divide-y divide-slate-100">
              {leaveList.map((item, idx) => {
                const isPending = (item.status ?? 0) === 0;
                const badge = getLeaveStatusBadge(item.status, lang);
                return (
                  <div
                    key={`${item.employeeId}-${item.fromDate}-${item.absenceId}-${idx}`}
                    className="p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/70"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-slate-900 text-sm">
                          {item.absenceName || item.absenceId}
                        </span>
                        <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${badge.className}`}>
                          {badge.label}
                        </span>
                      </div>
                      <div className="text-xs text-slate-500 mt-1">
                        {formatDateVi(item.fromDate)} → {formatDateVi(item.toDate || item.fromDate)} ·{' '}
                        <strong className="text-slate-700">{item.unit ?? 1} ngày</strong>
                      </div>
                      {item.notes && <div className="text-xs text-slate-600 mt-1">{item.notes}</div>}
                    </div>

                    {isPending && (
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => openEditLeave(item)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 text-slate-700 hover:bg-slate-200"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          Sửa
                        </button>
                        <button
                          type="button"
                          onClick={() => askCancelLeave(item)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-rose-50 text-rose-700 hover:bg-rose-100"
                        >
                          <XCircle className="w-3.5 h-3.5" />
                          Hủy đơn
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )
        ) : activeTab === 'overtime' ? (
          otList.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500">Chưa có đơn đăng ký tăng ca nào.</div>
          ) : (
            <div className="divide-y divide-slate-100">
              {otList.map((item, idx) => {
                const isApproved = Boolean(item.modifiedUserName);
                return (
                  <div
                    key={`${item.employeeId}-${item.fromDate}-${item.type}-${idx}`}
                    className="p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/70"
                  >
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-bold text-slate-900 text-sm">
                          OT{item.type} · {getOvertimeTypeLabel(item.type)}
                        </span>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                            isApproved
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : 'bg-amber-50 text-amber-700 border-amber-200'
                          }`}
                        >
                          {isApproved ? 'Đã duyệt' : 'Chờ duyệt'}
                        </span>
                      </div>
                      <div className="text-xs text-slate-500 mt-1">
                        Ngày: <strong className="text-slate-700">{formatDateVi(item.fromDate)}</strong> ·{' '}
                        <strong className="text-violet-700">{item.value ?? 0} giờ</strong>
                      </div>
                    </div>

                    {!isApproved && (
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => openEditOt(item)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 text-slate-700 hover:bg-slate-200"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          Sửa giờ
                        </button>
                        <button
                          type="button"
                          onClick={() => askDeleteOt(item)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-rose-50 text-rose-700 hover:bg-rose-100"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Xóa
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )
        ) : explainList.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">Chưa có đơn giải trình nào.</div>
        ) : (
          <div className="divide-y divide-slate-100">
            {explainList.map((item, idx) => {
              const isApproved = Boolean(item.modifiedUserName);
              return (
                <div
                  key={`${item.employeeId}-${item.fromDate}-${String(item.type)}-${idx}`}
                  className="p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/70"
                >
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-slate-900 text-sm">
                        {item.typeName || (item.type ? 'Về sớm' : 'Đi muộn')} ({item.value ?? 0} phút)
                      </span>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                          isApproved
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-amber-50 text-amber-700 border-amber-200'
                        }`}
                      >
                        {isApproved ? 'Đã duyệt' : 'Chờ duyệt'}
                      </span>
                    </div>
                    <div className="text-xs text-slate-500 mt-1">
                      Ngày phát sinh: <strong className="text-slate-700">{formatDateVi(item.fromDate)}</strong>
                    </div>
                    {item.reason && <div className="text-xs text-slate-600 mt-1">{item.reason}</div>}
                  </div>

                  {!isApproved && (
                    <button
                      type="button"
                      onClick={() => askDeleteExplain(item)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-rose-50 text-rose-700 hover:bg-rose-100 self-start sm:self-center shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Xóa đơn
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* LEAVE MODAL */}
      {leaveModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                {editingLeave ? 'Cập nhật đơn nghỉ phép' : 'Tạo đơn xin nghỉ phép'}
              </h3>
              <button
                type="button"
                onClick={() => setLeaveModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={submitLeave} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Loại nghỉ phép</label>
                <select
                  value={leaveForm.absenceId}
                  disabled={Boolean(editingLeave)}
                  onChange={(e) => setLeaveForm((f) => ({ ...f, absenceId: e.target.value }))}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white disabled:bg-slate-100 disabled:text-slate-500"
                >
                  {absenceTypes.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.name || a.id}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Từ ngày</label>
                  <input
                    type="date"
                    value={leaveForm.fromDate}
                    disabled={Boolean(editingLeave)}
                    onChange={(e) => {
                      const nextFrom = e.target.value;
                      setLeaveForm((f) => ({
                        ...f,
                        fromDate: nextFrom,
                        toDate: f.toDate < nextFrom ? nextFrom : f.toDate,
                      }));
                    }}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm disabled:bg-slate-100"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Đến ngày</label>
                  <input
                    type="date"
                    value={leaveForm.toDate}
                    min={leaveForm.fromDate}
                    onChange={(e) => setLeaveForm((f) => ({ ...f, toDate: e.target.value }))}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Buổi nghỉ</label>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { key: 'ALL_DAY', label: 'Cả ngày' },
                      { key: 'MORNING', label: 'Buổi sáng' },
                      { key: 'AFTERNOON', label: 'Buổi chiều' },
                    ] as { key: LeaveSession; label: string }[]
                  ).map((s) => (
                    <button
                      key={s.key}
                      type="button"
                      onClick={() => setLeaveForm((f) => ({ ...f, session: s.key }))}
                      className={`py-2 rounded-xl text-xs font-semibold border transition-colors ${
                        leaveForm.session === s.key
                          ? 'bg-blue-600 text-white border-blue-600'
                          : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
                <div className="mt-2 text-xs font-semibold text-blue-700">
                  Tổng số ngày nghỉ: {calculatedDays.toFixed(1)} ngày
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Lý do xin nghỉ</label>
                <textarea
                  rows={3}
                  value={leaveForm.notes}
                  onChange={(e) => setLeaveForm((f) => ({ ...f, notes: e.target.value }))}
                  placeholder="Nhập lý do chi tiết..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm resize-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setLeaveModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl text-xs font-semibold border border-slate-200 text-slate-700 hover:bg-slate-50"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2.5 rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white disabled:opacity-60"
                >
                  {submitting ? 'Đang gửi...' : editingLeave ? 'Cập nhật đơn' : 'Gửi đơn xin nghỉ'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* OVERTIME MODAL */}
      {otModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                {editingOt ? 'Cập nhật số giờ tăng ca' : 'Đăng ký làm thêm giờ (OT)'}
              </h3>
              <button
                type="button"
                onClick={() => setOtModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={submitOt} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Ngày làm thêm</label>
                <input
                  type="date"
                  value={otForm.fromDate}
                  disabled={Boolean(editingOt)}
                  onChange={(e) => setOtForm((f) => ({ ...f, fromDate: e.target.value }))}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm disabled:bg-slate-100"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Loại tăng ca</label>
                <select
                  value={otForm.type}
                  disabled={Boolean(editingOt)}
                  onChange={(e) => setOtForm((f) => ({ ...f, type: Number(e.target.value) }))}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white disabled:bg-slate-100"
                >
                  {(overtimeTypes.length > 0
                    ? overtimeTypes
                    : [
                        { type: 1, name: 'Tăng ca trước ca' },
                        { type: 2, name: 'Tăng ca sau ca' },
                        { type: 3, name: 'Tăng ca theo ngày' },
                      ]
                  ).map((t) => (
                    <option key={t.type} value={t.type}>
                      OT{t.type} - {t.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Số giờ tăng ca (0.5 - 12.0 giờ)
                </label>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setOtForm((f) => ({ ...f, hours: Math.max(0.5, Number((f.hours - 0.5).toFixed(1))) }))}
                    className="w-10 h-10 rounded-xl border border-slate-200 flex items-center justify-center hover:bg-slate-100"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <div className="flex-1 text-center text-lg font-extrabold text-slate-900">
                    {otForm.hours.toFixed(1)} giờ
                  </div>
                  <button
                    type="button"
                    onClick={() => setOtForm((f) => ({ ...f, hours: Math.min(12, Number((f.hours + 0.5).toFixed(1))) }))}
                    className="w-10 h-10 rounded-xl border border-slate-200 flex items-center justify-center hover:bg-slate-100"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setOtModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl text-xs font-semibold border border-slate-200 text-slate-700 hover:bg-slate-50"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2.5 rounded-xl text-xs font-bold bg-violet-600 hover:bg-violet-700 text-white disabled:opacity-60"
                >
                  {submitting ? 'Đang gửi...' : editingOt ? 'Cập nhật OT' : 'Gửi đăng ký OT'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* EXPLANATION MODAL */}
      {explainModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">Gửi giải trình đi muộn / về sớm</h3>
              <button
                type="button"
                onClick={() => setExplainModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={submitExplain} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Ngày phát sinh</label>
                <input
                  type="date"
                  value={explainForm.fromDate}
                  onChange={(e) => setExplainForm((f) => ({ ...f, fromDate: e.target.value }))}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Loại giải trình</label>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { key: 'LATE', label: 'Đi muộn' },
                      { key: 'EARLY', label: 'Về sớm' },
                      { key: 'FORGOT', label: 'Quên quẹt thẻ' },
                    ] as { key: ExplainKind; label: string }[]
                  ).map((k) => (
                    <button
                      key={k.key}
                      type="button"
                      onClick={() => setExplainForm((f) => ({ ...f, kind: k.key }))}
                      className={`py-2 rounded-xl text-xs font-semibold border transition-colors ${
                        explainForm.kind === k.key
                          ? 'bg-amber-500 text-white border-amber-500'
                          : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      {k.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Số phút phát sinh (1 - 480 phút)
                </label>
                <input
                  type="number"
                  min={1}
                  max={480}
                  value={explainForm.minutes}
                  onChange={(e) => setExplainForm((f) => ({ ...f, minutes: Number(e.target.value) }))}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Lý do giải trình *</label>
                <textarea
                  rows={3}
                  value={explainForm.reason}
                  onChange={(e) => setExplainForm((f) => ({ ...f, reason: e.target.value }))}
                  placeholder="Nhập lý do chi tiết..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm resize-none"
                  required
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setExplainModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl text-xs font-semibold border border-slate-200 text-slate-700 hover:bg-slate-50"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2.5 rounded-xl text-xs font-bold bg-amber-500 hover:bg-amber-600 text-white disabled:opacity-60"
                >
                  {submitting ? 'Đang gửi...' : 'Gửi giải trình'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={confirmState.open}
        title={confirmState.title}
        message={confirmState.message}
        confirmLabel={confirmState.confirmLabel}
        tone={confirmState.tone}
        loading={submitting}
        onConfirm={handleConfirmAction}
        onClose={() => setConfirmState((prev) => ({ ...prev, open: false, action: null }))}
      />
    </div>
  );
}
