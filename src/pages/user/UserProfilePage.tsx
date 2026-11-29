import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Building2,
  Briefcase,
  ShieldCheck,
  Calendar,
  Mail,
  Lock,
  Globe,
  LogOut,
  Eye,
  EyeOff,
  X,
} from 'lucide-react';
import { apiClient, extractErrorMessage } from '../../api/client';
import { ApiResponse, EmployeeDetailDto } from '../../types/api';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { useToast } from '../../context/ToastContext';
import { ConfirmModal } from '../../components/ConfirmModal';
import { formatDateVi, getInitials, localizePosition } from '../../utils/format';
import { getRoleBadge, getRoleDisplayName } from '../../utils/roles';

export function UserProfilePage() {
  const { user, roleType, logout } = useAuth();
  const { lang, setLang, t } = useLanguage();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [detail, setDetail] = useState<EmployeeDetailDto | null>(null);
  const [logoutOpen, setLogoutOpen] = useState(false);
  const [passModalOpen, setPassModalOpen] = useState(false);
  const [passForm, setPassForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [showPass, setShowPass] = useState({ current: false, next: false, confirm: false });
  const [savingPass, setSavingPass] = useState(false);

  useEffect(() => {
    if (!user?.employeeId) return;
    apiClient
      .get<ApiResponse<EmployeeDetailDto>>(`/api/employees/${user.employeeId}`)
      .then((res) => {
        if (res.data.success && res.data.data) setDetail(res.data.data);
      })
      .catch(() => {});
  }, [user?.employeeId]);

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    const { currentPassword, newPassword, confirmPassword } = passForm;
    if (!currentPassword || !newPassword || !confirmPassword) {
      showToast('Vui lòng nhập đầy đủ các trường mật khẩu.', 'error');
      return;
    }
    if (newPassword.length < 6) {
      showToast('Mật khẩu mới phải từ 6 ký tự trở lên.', 'error');
      return;
    }
    if (newPassword !== confirmPassword) {
      showToast('Xác nhận mật khẩu mới không khớp.', 'error');
      return;
    }

    setSavingPass(true);
    try {
      const res = await apiClient.post<ApiResponse<boolean>>('/api/Auth/change-password', {
        currentPassword,
        newPassword,
      });
      if (res.data.success) {
        showToast(res.data.message || 'Đổi mật khẩu thành công!', 'success');
        setPassModalOpen(false);
        setPassForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      } else {
        showToast(res.data.message || 'Đổi mật khẩu thất bại.', 'error');
      }
    } catch (err) {
      showToast(extractErrorMessage(err, 'Đổi mật khẩu thất bại.'), 'error');
    } finally {
      setSavingPass(false);
    }
  };

  const fullName = detail?.fullName || user?.fullName || user?.username || 'Nhân viên';
  const empCode = detail?.code || user?.employeeCode || `NV${user?.employeeId ?? 0}`;
  const notUpdated = lang === 'vi' ? 'Chưa cập nhật' : 'Not updated';
  const position = localizePosition(detail?.positionName, lang) || getRoleDisplayName(roleType, lang);

  return (
    <div className="space-y-6 max-w-3xl">
      {/* Profile Hero */}
      <div className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-2xs flex flex-col sm:flex-row sm:items-center gap-5">
        <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-600 to-indigo-700 text-white font-extrabold text-xl flex items-center justify-center shadow-lg shadow-blue-600/20 shrink-0">
          {getInitials(fullName)}
        </div>
        <div className="min-w-0">
          <h1 className="text-xl font-extrabold text-slate-900 truncate">{fullName}</h1>
          <p className="text-sm font-semibold text-blue-700 mt-0.5">
            {empCode} · {getRoleBadge(roleType, lang)}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            {lang === 'vi' ? 'Tài khoản' : 'Username'}: {user?.username}
          </p>
        </div>
      </div>

      {/* Work Information */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-100 text-xs font-bold uppercase tracking-wider text-slate-500">
          {lang === 'vi' ? 'Thông tin công tác' : 'Work Information'}
        </div>
        <div className="divide-y divide-slate-100 text-sm">
          <div className="px-5 py-3.5 flex items-center justify-between gap-4">
            <span className="inline-flex items-center gap-2.5 text-slate-500">
              <Building2 className="w-4 h-4 text-slate-400" />
              {lang === 'vi' ? 'Phòng ban' : 'Department'}
            </span>
            <span className="font-semibold text-slate-900 text-right">{detail?.departmentName || notUpdated}</span>
          </div>
          <div className="px-5 py-3.5 flex items-center justify-between gap-4">
            <span className="inline-flex items-center gap-2.5 text-slate-500">
              <Briefcase className="w-4 h-4 text-slate-400" />
              {lang === 'vi' ? 'Chức vụ' : 'Position'}
            </span>
            <span className="font-semibold text-slate-900 text-right">{position}</span>
          </div>
          <div className="px-5 py-3.5 flex items-center justify-between gap-4">
            <span className="inline-flex items-center gap-2.5 text-slate-500">
              <ShieldCheck className="w-4 h-4 text-slate-400" />
              {lang === 'vi' ? 'Vai trò hệ thống' : 'System Role'}
            </span>
            <span className="font-semibold text-slate-900 text-right">{getRoleDisplayName(roleType, lang)}</span>
          </div>
          <div className="px-5 py-3.5 flex items-center justify-between gap-4">
            <span className="inline-flex items-center gap-2.5 text-slate-500">
              <Calendar className="w-4 h-4 text-slate-400" />
              {lang === 'vi' ? 'Ngày vào phòng ban' : 'Join Date'}
            </span>
            <span className="font-semibold text-slate-900 text-right">
              {detail?.currentDepartmentFromDate ? formatDateVi(detail.currentDepartmentFromDate) : notUpdated}
            </span>
          </div>
          <div className="px-5 py-3.5 flex items-center justify-between gap-4">
            <span className="inline-flex items-center gap-2.5 text-slate-500">
              <Mail className="w-4 h-4 text-slate-400" />
              Email
            </span>
            <span className="font-semibold text-slate-900 text-right">{detail?.email || notUpdated}</span>
          </div>
        </div>
      </div>

      {/* Settings */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-100 text-xs font-bold uppercase tracking-wider text-slate-500">
          {lang === 'vi' ? 'Cài đặt tài khoản' : 'Account Settings'}
        </div>
        <div className="divide-y divide-slate-100">
          <button
            type="button"
            onClick={() => setPassModalOpen(true)}
            className="w-full px-5 py-4 flex items-center justify-between hover:bg-slate-50 transition-colors text-left"
          >
            <span className="inline-flex items-center gap-3 text-sm font-semibold text-slate-800">
              <Lock className="w-4 h-4 text-blue-600" />
              {t('change_password')}
            </span>
            <span className="text-xs font-semibold text-blue-600">
              {lang === 'vi' ? 'Cập nhật' : 'Update'}
            </span>
          </button>

          <div className="px-5 py-4 flex items-center justify-between gap-4">
            <span className="inline-flex items-center gap-3 text-sm font-semibold text-slate-800">
              <Globe className="w-4 h-4 text-indigo-600" />
              {t('language')}
            </span>
            <div className="inline-flex rounded-xl border border-slate-200 p-0.5 bg-slate-50">
              <button
                type="button"
                onClick={() => setLang('vi')}
                className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors ${
                  lang === 'vi' ? 'bg-white text-blue-700 shadow-2xs' : 'text-slate-500'
                }`}
              >
                Tiếng Việt
              </button>
              <button
                type="button"
                onClick={() => setLang('en')}
                className={`px-3 py-1 rounded-lg text-xs font-semibold transition-colors ${
                  lang === 'en' ? 'bg-white text-blue-700 shadow-2xs' : 'text-slate-500'
                }`}
              >
                English
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setLogoutOpen(true)}
            className="w-full px-5 py-4 flex items-center justify-between hover:bg-rose-50/70 transition-colors text-left"
          >
            <span className="inline-flex items-center gap-3 text-sm font-semibold text-rose-600">
              <LogOut className="w-4 h-4" />
              {t('logout')}
            </span>
          </button>
        </div>
      </div>

      {/* Change Password Modal */}
      {passModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">Đổi mật khẩu</h3>
              <button
                type="button"
                onClick={() => setPassModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleChangePassword} className="p-6 space-y-4">
              {(
                [
                  { key: 'currentPassword', visKey: 'current', label: 'Mật khẩu hiện tại' },
                  { key: 'newPassword', visKey: 'next', label: 'Mật khẩu mới (tối thiểu 6 ký tự)' },
                  { key: 'confirmPassword', visKey: 'confirm', label: 'Xác nhận mật khẩu mới' },
                ] as const
              ).map((field) => (
                <div key={field.key}>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">{field.label}</label>
                  <div className="relative">
                    <input
                      type={showPass[field.visKey] ? 'text' : 'password'}
                      value={passForm[field.key]}
                      onChange={(e) => setPassForm((f) => ({ ...f, [field.key]: e.target.value }))}
                      className="w-full px-3.5 pr-10 py-2.5 rounded-xl border border-slate-200 text-sm"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPass((s) => ({ ...s, [field.visKey]: !s[field.visKey] }))}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    >
                      {showPass[field.visKey] ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
              ))}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setPassModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl text-xs font-semibold border border-slate-200 text-slate-700"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={savingPass}
                  className="px-5 py-2.5 rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white disabled:opacity-60"
                >
                  {savingPass ? 'Đang lưu...' : 'Xác nhận đổi'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={logoutOpen}
        title="Đăng xuất tài khoản"
        message="Bạn có chắc chắn muốn đăng xuất khỏi cổng HRM không?"
        confirmLabel="Đăng xuất"
        tone="danger"
        onConfirm={() => {
          logout();
          navigate('/login', { replace: true });
        }}
        onClose={() => setLogoutOpen(false)}
      />
    </div>
  );
}
