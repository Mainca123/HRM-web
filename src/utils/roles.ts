export type RoleType = 'ADMIN' | 'HR' | 'MANAGER' | 'EMPLOYEE';

export function parseRole(role?: string | null): RoleType {
  if (!role || !role.trim()) return 'EMPLOYEE';
  const r = role.trim().toUpperCase();
  if (r === '1' || r === 'ADMIN' || r === 'ADMINISTRATION' || r.includes('ADMIN')) {
    return 'ADMIN';
  }
  if (r === '4' || r === 'HR' || r.includes('NHÂN SỰ') || r.includes('NHAN SU')) {
    return 'HR';
  }
  if (
    ['2', '6', '8', 'MANAGER'].includes(r) ||
    r.includes('QUẢN LÝ') ||
    r.includes('QUAN LY') ||
    r.includes('CHẤM CÔNG') ||
    r.includes('CHAM CONG')
  ) {
    return 'MANAGER';
  }
  return 'EMPLOYEE';
}

export function isAdminOrHrRole(role?: string | null): boolean {
  const roleType = parseRole(role);
  return roleType === 'ADMIN' || roleType === 'HR';
}

export function isManagementRole(roleType: RoleType): boolean {
  return roleType !== 'EMPLOYEE';
}

export function getRoleBadge(roleType: RoleType, lang: 'vi' | 'en' = 'vi'): string {
  switch (roleType) {
    case 'ADMIN':
      return 'Admin';
    case 'HR':
      return 'HR';
    case 'MANAGER':
      return lang === 'vi' ? 'Quản lý' : 'Manager';
    default:
      return lang === 'vi' ? 'Nhân viên' : 'Employee';
  }
}

export function getRoleDisplayName(roleType: RoleType, lang: 'vi' | 'en' = 'vi'): string {
  switch (roleType) {
    case 'ADMIN':
      return lang === 'vi' ? 'Quản trị viên (Admin)' : 'Administrator';
    case 'HR':
      return lang === 'vi' ? 'Nhân sự (HR)' : 'Human Resources';
    case 'MANAGER':
      return lang === 'vi' ? 'Quản lý phòng ban' : 'Department Manager';
    default:
      return lang === 'vi' ? 'Nhân viên' : 'Employee';
  }
}
