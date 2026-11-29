export function getInitials(fullName?: string | null): string {
  const cleaned = (fullName || 'NV').trim();
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  }
  return cleaned.slice(0, 2).toUpperCase();
}

export function formatDateVi(dateStr?: string | null): string {
  if (!dateStr) return '--';
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr.slice(0, 10);
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
}

export function formatIsoDate(date: Date): string {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export function formatTimeOnly(dateTimeStr?: string | null): string {
  if (!dateTimeStr) return '--:--:--';
  if (dateTimeStr.length >= 19 && dateTimeStr.includes('T')) {
    return dateTimeStr.slice(11, 19);
  }
  if (/^\d{2}:\d{2}(:\d{2})?$/.test(dateTimeStr.trim())) {
    return dateTimeStr.trim().length === 5 ? `${dateTimeStr.trim()}:00` : dateTimeStr.trim();
  }
  const d = new Date(dateTimeStr);
  if (Number.isNaN(d.getTime())) return dateTimeStr.slice(-8);
  return d.toTimeString().slice(0, 8);
}

export function localizePosition(raw?: string | null, lang: 'vi' | 'en' = 'vi'): string | null {
  if (!raw || !raw.trim()) return null;
  if (lang === 'en') return raw;
  const map: Record<string, string> = {
    staff: 'Nhân viên',
    'senior staff': 'Nhân viên chính',
    worker: 'Công nhân',
    leader: 'Tổ trưởng',
    'a.leader': 'Tổ phó',
    supervisor: 'Giám sát',
    manager: 'Quản lý',
    'project manager': 'Quản lý dự án',
    'operations manager': 'Quản lý vận hành',
    engineer: 'Kỹ sư',
    'senior engineer': 'Kỹ sư chính',
  };
  return map[raw.trim().toLowerCase()] || raw;
}

export function getOvertimeTypeLabel(type: number): string {
  switch (type) {
    case 1:
      return 'Tăng ca trước ca';
    case 2:
      return 'Tăng ca sau ca';
    case 3:
      return 'Tăng ca theo ngày';
    case 4:
      return 'Tăng ca cuối tuần';
    case 5:
      return 'Tăng ca ngày lễ';
    case 6:
      return 'Tăng ca đêm ngày lễ';
    default:
      return `Tăng ca loại ${type}`;
  }
}

export function getLeaveStatusBadge(status?: number | null, lang: 'vi' | 'en' = 'vi') {
  switch (status) {
    case 1:
      return {
        label: lang === 'vi' ? 'Đã duyệt' : 'Approved',
        className: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      };
    case 2:
      return {
        label: lang === 'vi' ? 'Từ chối' : 'Rejected',
        className: 'bg-rose-50 text-rose-700 border-rose-200',
      };
    case 3:
      return {
        label: lang === 'vi' ? 'Đã hủy' : 'Cancelled',
        className: 'bg-slate-100 text-slate-600 border-slate-200',
      };
    default:
      return {
        label: lang === 'vi' ? 'Chờ duyệt' : 'Pending',
        className: 'bg-amber-50 text-amber-700 border-amber-200',
      };
  }
}
