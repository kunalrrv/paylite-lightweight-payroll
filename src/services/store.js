import { createSeedData, PLANS } from '../data/seedData';

const STORAGE_KEY = 'paylite_saas_state_v2';

// Role-Based Access Control matrix
const PERMISSIONS = {
  SUPER_ADMIN: [
    'platform.manage',
    'tenants.view',
    'tenants.manage',
    'billing.platform',
    'audit.view',
  ],
  COMPANY_ADMIN: [
    'overview.company',
    'employees.view',
    'employees.manage',
    'payroll.view',
    'payroll.run',
    'payroll.approve',
    'leave.view',
    'leave.approve',
    'settings.manage',
    'billing.manage',
    'team.manage',
  ],
  HR_MANAGER: [
    'overview.company',
    'employees.view',
    'employees.manage',
    'payroll.view',
    'payroll.run',
    'payroll.approve',
    'leave.view',
    'leave.approve',
    'schedule.view',
  ],
  EMPLOYEE: [
    'portal.overview',
    'portal.payslips',
    'portal.leave',
    'portal.profile',
  ],
};

export function can(role, permission) {
  return Boolean(PERMISSIONS[role]?.includes(permission));
}

export function getPlanById(planId) {
  return PLANS.find((p) => p.id === planId) || PLANS[0];
}

export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.tenants) && Array.isArray(parsed.users)) {
        return parsed;
      }
    }
  } catch {
    // ignore corrupted storage and fall back to seed
  }
  const seed = createSeedData();
  saveState(seed);
  return seed;
}

export function saveState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage quota issues
  }
}

export function resetState() {
  const seed = createSeedData();
  saveState(seed);
  return seed;
}

export function makeId(prefix = 'id') {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export function nowTimestamp() {
  const d = new Date();
  const date = d.toISOString().slice(0, 10);
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${date} ${hh}:${mm}`;
}

export function getTenantActiveEmployeeCount(state, tenantId) {
  return state.employees.filter((e) => e.tenantId === tenantId && e.status !== 'Inactive').length;
}
