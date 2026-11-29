import React, { createContext, useContext, useState } from 'react';

export type Lang = 'vi' | 'en';

const LANG_KEY = 'hrm_portal_lang';

const DICT: Record<Lang, Record<string, string>> = {
  vi: {
    nav_home: 'Trang chủ',
    nav_history: 'Lịch sử',
    nav_timesheet: 'Bảng công',
    nav_requests: 'Đơn từ',
    nav_approvals: 'Duyệt đơn',
    nav_dept_stats: 'Thống kê phòng',
    nav_profile: 'Hồ sơ',
    greeting: 'Xin chào',
    check_in: 'CHECK-IN VÀO CA',
    check_out: 'CHECK-OUT TAN CA',
    check_done: 'ĐÃ HOÀN THÀNH CA HÔM NAY',
    work_days: 'Ngày công tháng',
    overtime: 'Giờ tăng ca',
    leave_balance: 'Phép năm còn lại',
    late_minutes: 'Đi muộn tháng này',
    quick_actions: 'Thao tác nhanh',
    recent_leaves: 'Đơn nghỉ phép gần đây',
    view_all: 'Xem tất cả',
    logout: 'Đăng xuất',
    change_password: 'Đổi mật khẩu',
    language: 'Ngôn ngữ',
  },
  en: {
    nav_home: 'Home',
    nav_history: 'History',
    nav_timesheet: 'Timesheet',
    nav_requests: 'Requests',
    nav_approvals: 'Approvals',
    nav_dept_stats: 'Dept Stats',
    nav_profile: 'Profile',
    greeting: 'Hello',
    check_in: 'CHECK-IN',
    check_out: 'CHECK-OUT',
    check_done: 'SHIFT COMPLETED TODAY',
    work_days: 'Work Days',
    overtime: 'Overtime Hours',
    leave_balance: 'Annual Leave Left',
    late_minutes: 'Late Minutes',
    quick_actions: 'Quick Actions',
    recent_leaves: 'Recent Leave Requests',
    view_all: 'View all',
    logout: 'Sign Out',
    change_password: 'Change Password',
    language: 'Language',
  },
};

interface LanguageContextValue {
  lang: Lang;
  setLang: (lang: Lang) => void;
  t: (key: string) => string;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>(() => {
    const saved = localStorage.getItem(LANG_KEY);
    return saved === 'en' ? 'en' : 'vi';
  });

  const setLang = (next: Lang) => {
    setLangState(next);
    localStorage.setItem(LANG_KEY, next);
  };

  const t = (key: string) => DICT[lang][key] || key;

  return (
    <LanguageContext.Provider value={{ lang, setLang, t }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLanguage must be used inside LanguageProvider');
  return ctx;
}
