import React, { useEffect, useState, useCallback } from 'react';
import { Check, X, RefreshCw, ClipboardCheck } from 'lucide-react';
import { apiClient, extractErrorMessage } from '../../api/client';
import {
  ApiResponse,
  EmployeeDetailDto,
  LeaveRequestDto,
  ManagerDashboardDto,
  OvertimeRequestDto,
  PagedResult,
  RegisterLateEarlyDto,
} from '../../types/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { ConfirmModal } from '../../components/ConfirmModal';
import { formatDateVi, getOvertimeTypeLabel } from '../../utils/format';

type ApprovalKind = 'leave' | 'overtime' | 'explain';

interface UnifiedPendingItem {
  key: string;
  kind: ApprovalKind;
  employeeId: number;
  employeeCode?: string | null;
  employeeFullName: string;
  departmentName?: string | null;
  fromDate: string;
  toDate?: string | null;
  title: string;
  detail: string;
  rawLeave?: LeaveRequestDto;
  rawOt?: OvertimeRequestDto;
  rawExplain?: RegisterLateEarlyDto;
}

export function UserApprovalsPage() {
  const { user, roleType } = useAuth();
  const { showToast } = useToast();

  const [scopeLabel, setScopeLabel] = useState('Toàn công ty');
  const [filter, setFilter] = useState<ApprovalKind>('leave');
  const [items, setItems] = useState<UnifiedPendingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);

  const [rejectReason, setRejectReason] = useState('');
  const [confirmAction, setConfirmAction] = useState<{
    open: boolean;
    mode: 'approve' | 'reject';
    item: UnifiedPendingItem | null;
  }>({ open: false, mode: 'approve', item: null });

  const loadPending = useCallback(async () => {
    setLoading(true);
    try {
      const currentEmpId = user?.employeeId;
      let myDeptId: string | undefined;
      let myDeptName: string | undefined;

      if (roleType === 'MANAGER' && currentEmpId) {
        try {
          const empRes = await apiClient.get<ApiResponse<EmployeeDetailDto>>(`/api/employees/${currentEmpId}`);
          myDeptId = empRes.data.data?.departmentId || undefined;
          myDeptName = empRes.data.data?.departmentName || undefined;
          if (myDeptName) setScopeLabel(myDeptName);
        } catch {
          // ignore
        }
      } else {
        setScopeLabel('Toàn công ty');
      }

      const [mgrRes, leaveRes, otRes, expRes] = await Promise.allSettled([
        apiClient.get<ApiResponse<ManagerDashboardDto>>('/api/dashboard/manager', {
          params: myDeptId ? { departmentId: myDeptId } : undefined,
        }),
        apiClient.get<ApiResponse<PagedResult<LeaveRequestDto>>>('/api/leave-requests', {
          params: { pageIndex: 1, pageSize: 50, status: 0 },
        }),
        apiClient.get<ApiResponse<PagedResult<OvertimeRequestDto>>>('/api/overtime/requests', {
          params: { pageIndex: 1, pageSize: 50 },
        }),
        apiClient.get<ApiResponse<PagedResult<RegisterLateEarlyDto>>>('/api/attendance/explain-late-early', {
          params: { pageIndex: 1, pageSize: 50 },
        }),
      ]);

      const mgrData = mgrRes.status === 'fulfilled' && mgrRes.value.data.success ? mgrRes.value.data.data : null;
      const unified: UnifiedPendingItem[] = [];

      // 1. Leaves
      const leaveMap = new Map<string, LeaveRequestDto>();
      (mgrData?.pendingLeaves || [])
        .filter((l) => (l.status ?? 0) === 0 && l.employeeId !== currentEmpId)
        .forEach((l) => leaveMap.set(`${l.employeeId}|${l.fromDate.slice(0, 10)}|${l.absenceId}`, l));
      if (leaveRes.status === 'fulfilled' && leaveRes.value.data.success) {
        (leaveRes.value.data.data?.items || [])
          .filter((l) => (l.status ?? 0) === 0 && l.employeeId !== currentEmpId)
          .forEach((l) => leaveMap.set(`${l.employeeId}|${l.fromDate.slice(0, 10)}|${l.absenceId}`, l));
      }
      leaveMap.forEach((l, k) => {
        unified.push({
          key: `leave:${k}`,
          kind: 'leave',
          employeeId: l.employeeId,
          employeeCode: l.employeeCode,
          employeeFullName: l.employeeFullName || `NV #${l.employeeId}`,
          departmentName: l.departmentName,
          fromDate: l.fromDate,
          toDate: l.toDate,
          title: l.absenceName || l.absenceId,
          detail: `${l.unit ?? 1} ngày${l.notes ? ` · ${l.notes}` : ''}`,
          rawLeave: l,
        });
      });

      // 2. Overtime
      if (otRes.status === 'fulfilled' && otRes.value.data.success) {
        (otRes.value.data.data?.items || [])
          .filter((o) => !o.modifiedUserName && o.employeeId !== currentEmpId)
          .forEach((o) => {
            unified.push({
              key: `ot:${o.employeeId}|${o.fromDate.slice(0, 10)}|${o.type}`,
              kind: 'overtime',
              employeeId: o.employeeId,
              employeeCode: o.employeeCode,
              employeeFullName: o.employeeFullName || `NV #${o.employeeId}`,
              departmentName: o.departmentName,
              fromDate: o.fromDate,
              toDate: o.toDate,
              title: `Tăng ca OT${o.type} (${getOvertimeTypeLabel(o.type)})`,
              detail: `${o.value ?? 0} giờ`,
              rawOt: o,
            });
          });
      }

      // 3. Explanations
      const expMap = new Map<string, RegisterLateEarlyDto>();
      (mgrData?.pendingLateEarlies || [])
        .filter((e) => !e.modifiedUserName && e.employeeId !== currentEmpId)
        .forEach((e) => expMap.set(`${e.employeeId}|${e.fromDate.slice(0, 10)}|${String(e.type)}`, e));
      if (expRes.status === 'fulfilled' && expRes.value.data.success) {
        (expRes.value.data.data?.items || [])
          .filter((e) => !e.modifiedUserName && e.employeeId !== currentEmpId)
          .forEach((e) => expMap.set(`${e.employeeId}|${e.fromDate.slice(0, 10)}|${String(e.type)}`, e));
      }
      expMap.forEach((e, k) => {
        unified.push({
          key: `exp:${k}`,
          kind: 'explain',
          employeeId: e.employeeId,
          employeeCode: e.employeeCode,
          employeeFullName: e.employeeFullName || `NV #${e.employeeId}`,
          departmentName: e.departmentName,
          fromDate: e.fromDate,
          toDate: e.toDate,
          title: `Giải trình (${e.typeName || (e.type ? 'Về sớm' : 'Đi muộn')})`,
          detail: `${e.value ?? 0} phút${e.reason ? ` · ${e.reason}` : ''}`,
          rawExplain: e,
        });
      });

      const scoped =
        roleType === 'MANAGER' && myDeptName
          ? unified.filter((i) => !i.departmentName || i.departmentName.toLowerCase() === myDeptName?.toLowerCase())
          : unified;

      setItems(scoped);
    } finally {
      setLoading(false);
    }
  }, [user?.employeeId, roleType]);

  useEffect(() => {
    loadPending();
  }, [loadPending]);

  const executeDecision = async () => {
    const { item, mode } = confirmAction;
    if (!item) return;
    setProcessing(true);
    try {
      if (mode === 'approve') {
        if (item.kind === 'leave' && item.rawLeave) {
          await apiClient.post('/api/leave-requests/approve', {
            employeeId: item.rawLeave.employeeId,
            fromDate: item.rawLeave.fromDate.slice(0, 10),
            absenceId: item.rawLeave.absenceId,
          });
        } else if (item.kind === 'overtime' && item.rawOt) {
          await apiClient.put('/api/overtime/requests', {
            employeeId: item.rawOt.employeeId,
            fromDate: item.rawOt.fromDate.slice(0, 10),
            type: item.rawOt.type,
            value: item.rawOt.value ?? 1,
          });
        } else if (item.kind === 'explain' && item.rawExplain) {
          await apiClient.put('/api/attendance/explain-late-early/approve', {
            employeeId: item.rawExplain.employeeId,
            fromDate: item.rawExplain.fromDate.slice(0, 10),
            type: item.rawExplain.type,
          });
        }
        showToast(`Đã phê duyệt đơn của ${item.employeeFullName}!`, 'success');
      } else {
        if (item.kind === 'leave' && item.rawLeave) {
          await apiClient.post('/api/leave-requests/reject', {
            employeeId: item.rawLeave.employeeId,
            fromDate: item.rawLeave.fromDate.slice(0, 10),
            absenceId: item.rawLeave.absenceId,
            reason: rejectReason.trim() || 'Không phù hợp kế hoạch công tác',
          });
        } else if (item.kind === 'overtime' && item.rawOt) {
          await apiClient.delete('/api/overtime/requests', {
            params: {
              employeeId: item.rawOt.employeeId,
              fromDate: item.rawOt.fromDate.slice(0, 10),
              type: item.rawOt.type,
            },
          });
        } else if (item.kind === 'explain' && item.rawExplain) {
          await apiClient.delete('/api/attendance/explain-late-early', {
            params: {
              employeeId: item.rawExplain.employeeId,
              fromDate: item.rawExplain.fromDate.slice(0, 10),
              type: item.rawExplain.type,
            },
          });
        }
        showToast(`Đã từ chối đơn của ${item.employeeFullName}.`, 'info');
      }
      setItems((prev) => prev.filter((x) => x.key !== item.key));
    } catch (err) {
      showToast(extractErrorMessage(err, 'Không thể xử lý đơn này.'), 'error');
    } finally {
      setProcessing(false);
      setConfirmAction({ open: false, mode: 'approve', item: null });
      setRejectReason('');
    }
  };

  const leaveItems = items.filter((i) => i.kind === 'leave');
  const otItems = items.filter((i) => i.kind === 'overtime');
  const expItems = items.filter((i) => i.kind === 'explain');
  const visible = filter === 'leave' ? leaveItems : filter === 'overtime' ? otItems : expItems;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900">Phê duyệt đơn từ</h1>
          <p className="text-sm text-slate-500">Phạm vi quản lý: {scopeLabel}</p>
        </div>
        <button
          type="button"
          onClick={loadPending}
          disabled={loading}
          className="p-2.5 rounded-xl bg-white border border-slate-200 text-slate-600 hover:bg-slate-100"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      <div className="flex flex-wrap gap-2">
        {(
          [
            { key: 'leave', label: `Nghỉ phép (${leaveItems.length})` },
            { key: 'overtime', label: `Tăng ca (${otItems.length})` },
            { key: 'explain', label: `Giải trình (${expItems.length})` },
          ] as { key: ApprovalKind; label: string }[]
        ).map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setFilter(t.key)}
            className={`px-4 py-2 rounded-xl text-xs font-bold border transition-all ${
              filter === t.key
                ? 'bg-indigo-600 text-white border-indigo-600'
                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden">
        {loading ? (
          <div className="p-10 text-center text-sm text-slate-500">Đang tải đơn chờ duyệt...</div>
        ) : visible.length === 0 ? (
          <div className="p-10 text-center">
            <ClipboardCheck className="w-10 h-10 text-slate-300 mx-auto mb-2" />
            <p className="text-sm text-slate-500">Không có đơn nào đang chờ phê duyệt.</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {visible.map((item) => (
              <div
                key={item.key}
                className="p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/70"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-bold text-slate-900 text-sm">{item.employeeFullName}</span>
                    {item.departmentName && (
                      <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[11px] font-medium">
                        {item.departmentName}
                      </span>
                    )}
                  </div>
                  <div className="text-xs font-semibold text-indigo-700 mt-1">{item.title}</div>
                  <div className="text-xs text-slate-500 mt-0.5">
                    {formatDateVi(item.fromDate)}
                    {item.toDate && item.toDate.slice(0, 10) !== item.fromDate.slice(0, 10)
                      ? ` → ${formatDateVi(item.toDate)}`
                      : ''}{' '}
                    · {item.detail}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setConfirmAction({ open: true, mode: 'approve', item })}
                    className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-700 text-white"
                  >
                    <Check className="w-3.5 h-3.5" />
                    Duyệt
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setRejectReason('');
                      setConfirmAction({ open: true, mode: 'reject', item });
                    }}
                    className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl text-xs font-bold bg-rose-50 hover:bg-rose-100 text-rose-700"
                  >
                    <X className="w-3.5 h-3.5" />
                    Từ chối
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <ConfirmModal
        open={confirmAction.open}
        title={confirmAction.mode === 'approve' ? 'Xác nhận phê duyệt' : 'Xác nhận từ chối đơn'}
        message={
          confirmAction.item
            ? `Bạn có chắc chắn muốn ${confirmAction.mode === 'approve' ? 'phê duyệt' : 'từ chối'} đơn của ${
                confirmAction.item.employeeFullName
              } (${formatDateVi(confirmAction.item.fromDate)})?`
            : ''
        }
        confirmLabel={confirmAction.mode === 'approve' ? 'Phê duyệt' : 'Từ chối'}
        tone={confirmAction.mode === 'approve' ? 'primary' : 'danger'}
        loading={processing}
        onConfirm={executeDecision}
        onClose={() => setConfirmAction({ open: false, mode: 'approve', item: null })}
      >
        {confirmAction.mode === 'reject' && confirmAction.item?.kind === 'leave' && (
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Lý do từ chối</label>
            <input
              type="text"
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="VD: Không phù hợp kế hoạch công tác..."
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-sm"
            />
          </div>
        )}
      </ConfirmModal>
    </div>
  );
}
