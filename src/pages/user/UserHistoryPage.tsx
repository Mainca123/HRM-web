import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { ChevronLeft, ChevronRight, RefreshCw, Clock, MapPin } from 'lucide-react';
import { apiClient, extractErrorMessage } from '../../api/client';
import { ApiResponse, TimeInTimeOutDto } from '../../types/api';
import { useToast } from '../../context/ToastContext';
import { formatDateVi, formatTimeOnly } from '../../utils/format';

type FilterType = 'all' | 'ontime' | 'late_early' | 'absent';

export function UserHistoryPage() {
  const { showToast } = useToast();
  const today = new Date();
  const [month, setMonth] = useState(today.getMonth() + 1);
  const [year, setYear] = useState(today.getFullYear());
  const [filter, setFilter] = useState<FilterType>('all');
  const [records, setRecords] = useState<TimeInTimeOutDto[]>([]);
  const [loading, setLoading] = useState(true);

  const loadHistory = useCallback(
    async (m: number, y: number) => {
      setLoading(true);
      try {
        const res = await apiClient.get<ApiResponse<TimeInTimeOutDto[]>>('/api/attendance/my-history', {
          params: { month: m, year: y },
        });
        if (res.data.success) {
          setRecords(res.data.data || []);
        } else {
          showToast(res.data.message || 'Không tải được lịch sử chấm công.', 'error');
        }
      } catch (err) {
        showToast(extractErrorMessage(err, 'Lỗi tải lịch sử chấm công.'), 'error');
      } finally {
        setLoading(false);
      }
    },
    [showToast]
  );

  useEffect(() => {
    loadHistory(month, year);
  }, [month, year, loadHistory]);

  const handlePrevMonth = () => {
    if (month > 1) setMonth((m) => m - 1);
    else {
      setMonth(12);
      setYear((y) => y - 1);
    }
  };

  const handleNextMonth = () => {
    if (month < 12) setMonth((m) => m + 1);
    else {
      setMonth(1);
      setYear((y) => y + 1);
    }
  };

  const filteredRecords = useMemo(() => {
    switch (filter) {
      case 'ontime':
        return records.filter((r) => (r.lateMinutes || 0) === 0 && (r.earlyMinutes || 0) === 0 && Boolean(r.timeIn));
      case 'late_early':
        return records.filter((r) => (r.lateMinutes || 0) > 0 || (r.earlyMinutes || 0) > 0);
      case 'absent':
        return records.filter((r) => !r.timeIn && !r.timeOut);
      default:
        return records;
    }
  }, [records, filter]);

  const summary = useMemo(() => {
    const onTime = records.filter((r) => (r.lateMinutes || 0) === 0 && (r.earlyMinutes || 0) === 0 && Boolean(r.timeIn)).length;
    const lateEarly = records.filter((r) => (r.lateMinutes || 0) > 0 || (r.earlyMinutes || 0) > 0).length;
    const absent = records.filter((r) => !r.timeIn && !r.timeOut).length;
    return { total: records.length, onTime, lateEarly, absent };
  }, [records]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900">Lịch sử chấm công</h1>
          <p className="text-sm text-slate-500">Tra cứu chi tiết giờ vào/ra cá nhân theo từng tháng</p>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex items-center bg-white border border-slate-200 rounded-xl p-1 shadow-2xs">
            <button
              type="button"
              onClick={handlePrevMonth}
              className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-600"
              aria-label="Tháng trước"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <div className="px-3 text-sm font-bold text-slate-800 min-w-[120px] text-center">
              Tháng {month}/{year}
            </div>
            <button
              type="button"
              onClick={handleNextMonth}
              className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-600"
              aria-label="Tháng sau"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
          <button
            type="button"
            onClick={() => loadHistory(month, year)}
            disabled={loading}
            className="p-2.5 rounded-xl bg-white border border-slate-200 text-slate-600 hover:bg-slate-100"
            title="Làm mới"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Filter Pills */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            { key: 'all', label: `Tất cả (${summary.total})` },
            { key: 'ontime', label: `Đúng giờ (${summary.onTime})` },
            { key: 'late_early', label: `Muộn / Sớm (${summary.lateEarly})` },
            { key: 'absent', label: `Vắng (${summary.absent})` },
          ] as { key: FilterType; label: string }[]
        ).map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setFilter(tab.key)}
            className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-all border ${
              filter === tab.key
                ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Table / List */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden">
        {loading ? (
          <div className="p-10 text-center text-sm text-slate-500">Đang tải dữ liệu chấm công...</div>
        ) : filteredRecords.length === 0 ? (
          <div className="p-10 text-center">
            <Clock className="w-10 h-10 text-slate-300 mx-auto mb-2" />
            <p className="text-sm font-medium text-slate-500">
              Không có dữ liệu chấm công tháng {month}/{year}
            </p>
          </div>
        ) : (
          <>
            {/* Mobile Card List (<640px) — no horizontal scroll needed */}
            <div className="sm:hidden divide-y divide-slate-100">
              {filteredRecords.map((item, i) => {
                const late = item.lateMinutes || 0;
                const early = item.earlyMinutes || 0;
                const isAbsent = !item.timeIn && !item.timeOut;
                return (
                  <div key={`m-${item.workingDay}-${i}`} className="p-4 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <div className="text-sm font-bold text-slate-900">{formatDateVi(item.workingDay)}</div>
                        <div className="text-xs text-slate-500">{item.shiftName || item.shiftId || 'HC'}</div>
                      </div>
                      {isAbsent ? (
                        <span className="inline-flex px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200">
                          Vắng
                        </span>
                      ) : late > 0 || early > 0 ? (
                        <span className="inline-flex px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                          {late > 0 ? `Muộn ${late}p` : ''}
                          {late > 0 && early > 0 ? ' · ' : ''}
                          {early > 0 ? `Sớm ${early}p` : ''}
                        </span>
                      ) : (
                        <span className="inline-flex px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                          Đúng giờ
                        </span>
                      )}
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-xs bg-slate-50 rounded-xl p-2.5">
                      <div>
                        <span className="text-slate-400">Vào: </span>
                        <span className="font-mono font-bold text-emerald-700">{formatTimeOnly(item.timeIn)}</span>
                      </div>
                      <div>
                        <span className="text-slate-400">Ra: </span>
                        <span className="font-mono font-bold text-blue-700">{formatTimeOnly(item.timeOut)}</span>
                      </div>
                    </div>
                    {item.notes && (
                      <div className="text-xs text-slate-500 flex items-center gap-1 truncate">
                        <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span className="truncate">{item.notes}</span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Desktop Table (>=640px) */}
            <div className="hidden sm:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-100 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="py-3 px-4">Ngày</th>
                  <th className="py-3 px-4">Ca làm việc</th>
                  <th className="py-3 px-4">Giờ vào</th>
                  <th className="py-3 px-4">Giờ ra</th>
                  <th className="py-3 px-4">Trạng thái</th>
                  <th className="py-3 px-4">Ghi chú / GPS</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredRecords.map((item, i) => {
                  const late = item.lateMinutes || 0;
                  const early = item.earlyMinutes || 0;
                  const isAbsent = !item.timeIn && !item.timeOut;
                  return (
                    <tr key={`${item.workingDay}-${i}`} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3.5 px-4 font-bold text-slate-900 whitespace-nowrap">
                        {formatDateVi(item.workingDay)}
                      </td>
                      <td className="py-3.5 px-4 text-slate-600 whitespace-nowrap">
                        {item.shiftName || item.shiftId || 'HC'}
                      </td>
                      <td className="py-3.5 px-4 font-mono font-semibold text-emerald-700 whitespace-nowrap">
                        {formatTimeOnly(item.timeIn)}
                      </td>
                      <td className="py-3.5 px-4 font-mono font-semibold text-blue-700 whitespace-nowrap">
                        {formatTimeOnly(item.timeOut)}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        {isAbsent ? (
                          <span className="inline-flex px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200">
                            Vắng
                          </span>
                        ) : late > 0 || early > 0 ? (
                          <span className="inline-flex px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                            {late > 0 ? `Muộn ${late}p` : ''}
                            {late > 0 && early > 0 ? ' · ' : ''}
                            {early > 0 ? `Sớm ${early}p` : ''}
                          </span>
                        ) : (
                          <span className="inline-flex px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            Đúng giờ
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-500 max-w-xs truncate">
                        {item.notes ? (
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            <span className="truncate">{item.notes}</span>
                          </span>
                        ) : (
                          '--'
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          </>
        )}
      </div>
    </div>
  );
}
