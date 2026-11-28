export const STAFF_ROLES = ['TECHNICIAN', 'SERVICE_ADVISOR', 'ADMIN'];

export function normalizeRole(role) {
  const normalized = String(role || 'CUSTOMER').trim().toUpperCase();
  return ['CUSTOMER', ...STAFF_ROLES].includes(normalized) ? normalized : 'CUSTOMER';
}

export function isStaffRole(role) {
  return STAFF_ROLES.includes(normalizeRole(role));
}

export function canManageUsers(role) {
  return normalizeRole(role) === 'ADMIN';
}
