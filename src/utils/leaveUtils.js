// Pure utilities for multi-year leave tracking, carry-forward balances, filtering, and pagination

export const CURRENT_LEAVE_YEAR = 2026;
export const LEAVE_PAGE_SIZE = 10;

export const MONTH_OPTIONS = [
  { value: '1', label: 'January' },
  { value: '2', label: 'February' },
  { value: '3', label: 'March' },
  { value: '4', label: 'April' },
  { value: '5', label: 'May' },
  { value: '6', label: 'June' },
  { value: '7', label: 'July' },
  { value: '8', label: 'August' },
  { value: '9', label: 'September' },
  { value: '10', label: 'October' },
  { value: '11', label: 'November' },
  { value: '12', label: 'December' },
];

export const DAY_OPTIONS = Array.from({ length: 31 }, (_, idx) => {
  const num = idx + 1;
  return { value: String(num), label: String(num).padStart(2, '0') };
});

export function parseIsoParts(isoDate) {
  if (!isoDate || typeof isoDate !== 'string') return null;
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) return null;
  return { year: parts[0], month: parts[1], day: parts[2] };
}

export function getLeaveYear(isoDate, fallback = CURRENT_LEAVE_YEAR) {
  const parsed = parseIsoParts(isoDate);
  return parsed ? parsed.year : fallback;
}

/** Collect sorted year options from leave records, employee carry-forward maps, and baseline years */
export function getAvailableLeaveYears(leaveRequests = [], employees = []) {
  const years = new Set([CURRENT_LEAVE_YEAR - 1, CURRENT_LEAVE_YEAR, CURRENT_LEAVE_YEAR + 1]);
  leaveRequests.forEach((req) => {
    const start = parseIsoParts(req.startDate);
    const end = parseIsoParts(req.endDate);
    if (start?.year) years.add(start.year);
    if (end?.year) years.add(end.year);
  });
  employees.forEach((emp) => {
    const cf = emp.carryForwardByYear;
    if (cf && typeof cf === 'object') {
      Object.keys(cf).forEach((yr) => {
        const n = Number(yr);
        if (Number.isFinite(n)) years.add(n);
      });
    }
  });
  return Array.from(years).sort((a, b) => b - a);
}

/** Check whether a leave request matches Year / Month / Day filters */
export function matchesDateFilter(req, { year = 'all', month = 'all', day = 'all' } = {}) {
  const start = parseIsoParts(req.startDate);
  if (!start) return year === 'all' && month === 'all' && day === 'all';
  const end = parseIsoParts(req.endDate) || start;

  // Build normalized inclusive range for exact day checks when year & month are known
  if (year !== 'all' && month !== 'all' && day !== 'all') {
    const y = Number(year);
    const m = String(Number(month)).padStart(2, '0');
    const d = String(Number(day)).padStart(2, '0');
    const target = `${y}-${m}-${d}`;
    return target >= req.startDate && target <= (req.endDate || req.startDate);
  }

  if (year !== 'all') {
    const y = Number(year);
    if (y < start.year || y > end.year) return false;
  }

  if (month !== 'all') {
    const m = Number(month);
    if (start.year === end.year) {
      if (m < start.month || m > end.month) return false;
    } else if (year !== 'all') {
      const y = Number(year);
      if (y === start.year && m < start.month) return false;
      if (y === end.year && m > end.month) return false;
    } else if (start.month !== m && end.month !== m) {
      return false;
    }
  }

  if (day !== 'all') {
    const d = Number(day);
    if (start.year === end.year && start.month === end.month) {
      if (d < start.day || d > end.day) return false;
    } else if (start.day !== d && end.day !== d) {
      return false;
    }
  }

  return true;
}

/** Calculate an employee's base allowed, carry-forward, used, pending, and remaining leave days for a given year */
export function getEmployeeYearBalance(employee, leaveRequests = [], year = CURRENT_LEAVE_YEAR) {
  if (!employee) {
    return {
      year,
      baseAllowance: 0,
      carryForward: 0,
      totalAllowed: 0,
      usedDays: 0,
      pendingDays: 0,
      remainingDays: 0,
      availableToApply: 0,
    };
  }

  const baseAllowance = Math.max(0, Number(employee.holidayAllowance) || 0);
  const carryForward = Math.max(0, Number(employee.carryForwardByYear?.[year] ?? 0) || 0);
  const totalAllowed = roundDays(baseAllowance + carryForward);

  const empReqs = leaveRequests.filter(
    (req) => req.employeeId === employee.id && req.paid && getLeaveYear(req.startDate) === Number(year)
  );

  const usedDays = roundDays(
    empReqs
      .filter((req) => req.status === 'Approved')
      .reduce((sum, req) => sum + (Number(req.days) || 0), 0)
  );

  const pendingDays = roundDays(
    empReqs
      .filter((req) => req.status === 'Pending')
      .reduce((sum, req) => sum + (Number(req.days) || 0), 0)
  );

  const remainingDays = roundDays(Math.max(0, totalAllowed - usedDays));
  const availableToApply = roundDays(Math.max(0, remainingDays - pendingDays));

  return {
    year: Number(year),
    baseAllowance,
    carryForward,
    totalAllowed,
    usedDays,
    pendingDays,
    remainingDays,
    availableToApply,
  };
}

/** Count approved paid vacation/holiday days matching an employee and date filter */
export function getFilteredVacationDays(employeeId, leaveRequests = [], filter = {}) {
  return roundDays(
    leaveRequests
      .filter(
        (req) =>
          req.employeeId === employeeId &&
          req.paid &&
          req.status === 'Approved' &&
          matchesDateFilter(req, filter)
      )
      .reduce((sum, req) => sum + (Number(req.days) || 0), 0)
  );
}

/** Paginate any array cleanly */
export function paginate(items = [], page = 1, pageSize = LEAVE_PAGE_SIZE) {
  const totalItems = items.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const startIndex = (safePage - 1) * pageSize;
  const endIndex = Math.min(startIndex + pageSize, totalItems);
  return {
    pageItems: items.slice(startIndex, endIndex),
    currentPage: safePage,
    totalPages,
    totalItems,
    startDisplay: totalItems === 0 ? 0 : startIndex + 1,
    endDisplay: endIndex,
  };
}

export function roundDays(value) {
  return Math.round((Number(value) + Number.EPSILON) * 10) / 10;
}
