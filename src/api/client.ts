import axios from 'axios';

function normalizeBaseUrl(url?: string): string {
  if (!url) return '';
  return url.trim().replace(/\/+$/, '').replace(/\/api$/i, '');
}

// Thứ tự ưu tiên:
// 1. Runtime config (public/config.js -> dist/config.js) - đổi được không cần build lại
// 2. Biến môi trường Vite (.env -> VITE_API_BASE_URL)
// 3. Chuỗi rỗng '' - dùng đường dẫn tương đối /api qua proxy (Vite dev / Nginx Docker)
export const API_BASE_URL =
  normalizeBaseUrl(window.__APP_CONFIG__?.API_BASE_URL) ||
  normalizeBaseUrl(import.meta.env.VITE_API_BASE_URL) ||
  '';

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
  timeout: 30000,
});

apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('hrm_admin_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('hrm_admin_token');
      localStorage.removeItem('hrm_admin_user');
      if (!window.location.pathname.includes('/login')) {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export function extractErrorMessage(err: unknown, fallback = 'Đã xảy ra lỗi. Vui lòng thử lại.'): string {
  if (axios.isAxiosError(err)) {
    const data = err.response?.data as { message?: string; errors?: string[]; title?: string } | undefined;
    if (data?.message) return data.message;
    if (Array.isArray(data?.errors) && data.errors.length > 0) return data.errors[0];
    if (data?.title) return data.title;
    if (err.response?.status === 403) return 'Bạn không có quyền thực hiện thao tác này.';
    if (err.response?.status === 404) return 'Không tìm thấy dữ liệu yêu cầu.';
    if (err.response?.status && err.response.status >= 500) {
      return `Lỗi máy chủ (${err.response.status}). Vui lòng thử lại sau.`;
    }
  }
  if (err instanceof Error && err.message) return err.message;
  return fallback;
}

export function exportToCsv(filename: string, headers: string[], rows: (string | number | null | undefined)[][]) {
  const escapeCell = (val: string | number | null | undefined) => {
    const str = val == null ? '' : String(val);
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const csvContent =
    '\uFEFF' +
    [headers.map(escapeCell).join(','), ...rows.map((r) => r.map(escapeCell).join(','))].join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}


export async function captureWebLocationNote(): Promise<string> {
  if (typeof navigator === 'undefined' || !navigator.geolocation) {
    return 'Web Check-in (Trình duyệt không hỗ trợ GPS)';
  }
  return new Promise((resolve) => {
    const timeoutId = window.setTimeout(() => {
      resolve('Web Check-in (GPS: Chưa xác định được tọa độ)');
    }, 4000);

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        window.clearTimeout(timeoutId);
        const lat = pos.coords.latitude.toFixed(6);
        const lng = pos.coords.longitude.toFixed(6);
        resolve(`GPS: ${lat}, ${lng} (Web)`);
      },
      () => {
        window.clearTimeout(timeoutId);
        resolve('Web Check-in (GPS: Không cấp quyền vị trí)');
      },
      { enableHighAccuracy: false, timeout: 3500, maximumAge: 60000 }
    );
  });
}
