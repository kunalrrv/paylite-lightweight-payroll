// Pure payroll & formatting utilities for Paylite

export const FREQUENCIES = {
  weekly: { id: 'weekly', label: 'Weekly', periodsPerYear: 52, days: 7, description: '52 pay runs per year' },
  biweekly: { id: 'biweekly', label: 'Bi-weekly', periodsPerYear: 26, days: 14, description: '26 pay runs per year (every 2 weeks)' },
  semimonthly: { id: 'semimonthly', label: 'Semi-monthly', periodsPerYear: 24, days: 15, description: '24 pay runs per year (1st & 15th)' },
  monthly: { id: 'monthly', label: 'Monthly', periodsPerYear: 12, days: 30, description: '12 pay runs per year' },
  offcycle: { id: 'offcycle', label: 'Off-cycle', periodsPerYear: 0, days: 0, description: 'One-off bonus, settlement, or correction' },
};

export const REGULAR_FREQUENCIES = ['weekly', 'biweekly', 'semimonthly', 'monthly'];

export function roundMoney(val) {
  return Math.round((Number(val) + Number.EPSILON) * 100) / 100;
}

export function formatCurrency(amount, currency = 'USD') {
  const safe = Number.isFinite(Number(amount)) ? Number(amount) : 0;
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(safe);
  } catch {
    return `$${safe.toFixed(2)}`;
  }
}

export function formatCurrencyCompact(amount, currency = 'USD') {
  const safe = Number.isFinite(Number(amount)) ? Number(amount) : 0;
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency,
      maximumFractionDigits: 0,
    }).format(safe);
  } catch {
    return `$${Math.round(safe)}`;
  }
}

export function formatDate(isoDate) {
  if (!isoDate) return '—';
  const [y, m, d] = isoDate.split('-').map(Number);
  if (!y || !m || !d) return isoDate;
  const date = new Date(Date.UTC(y, m - 1, d));
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
}

export function getInitials(name = '') {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('') || '?';
}

export function maskAccount(last4 = '0000') {
  return `•••• ${String(last4).slice(-4)}`;
}

/** Daily equivalent rate for holiday pay calculations */
export function getDailyRate(employee) {
  if (!employee) return 0;
  if (employee.payType === 'hourly') {
    return roundMoney((Number(employee.basePay) || 0) * 8);
  }
  // Standard 260 working days / year
  return roundMoney((Number(employee.basePay) || 0) / 260);
}

/** Hourly equivalent rate for overtime calculations */
export function getHourlyRate(employee) {
  if (!employee) return 0;
  if (employee.payType === 'hourly') {
    return roundMoney(Number(employee.basePay) || 0);
  }
  return roundMoney((Number(employee.basePay) || 0) / 2080);
}

/** Default hours in a pay period for hourly workers */
export function getStandardHours(frequency) {
  switch (frequency) {
    case 'weekly': return 40;
    case 'biweekly': return 80;
    case 'semimonthly': return 86.67;
    case 'monthly': return 173.33;
    default: return 0;
  }
}

/** Compute default base pay for an employee in a given pay run frequency */
export function computeBasePayForPeriod(employee, frequency, regularHours) {
  if (frequency === 'offcycle') return 0;
  if (employee.payType === 'hourly') {
    const hrs = regularHours !== undefined ? Number(regularHours) : getStandardHours(frequency);
    return roundMoney(hrs * (Number(employee.basePay) || 0));
  }
  const periods = FREQUENCIES[frequency]?.periodsPerYear || 12;
  return roundMoney((Number(employee.basePay) || 0) / periods);
}

/** Compute a full payroll line item from editable inputs */
export function computeLineItem(item) {
  const basePay = roundMoney(Number(item.basePay) || 0);
  const holidayPay = roundMoney((Number(item.holidayDays) || 0) * (Number(item.dailyRate) || 0) * (Number(item.holidayMultiplier) || 1));
  const overtimePay = roundMoney((Number(item.overtimeHours) || 0) * (Number(item.hourlyRate) || 0) * (Number(item.overtimeMultiplier) || 1.5));
  const bonus = roundMoney(Number(item.bonus) || 0);
  const grossPay = roundMoney(basePay + holidayPay + overtimePay + bonus);

  const taxRate = Number(item.taxRate) >= 0 ? Number(item.taxRate) : 18;
  const taxAmount = roundMoney(grossPay * (taxRate / 100));
  const otherDeductions = roundMoney(Number(item.otherDeductions) || 0);
  const totalDeductions = roundMoney(taxAmount + otherDeductions);
  const netPay = roundMoney(Math.max(0, grossPay - totalDeductions));

  return {
    ...item,
    basePay,
    holidayPay,
    overtimePay,
    bonus,
    grossPay,
    taxAmount,
    otherDeductions,
    totalDeductions,
    netPay,
  };
}

/** Build a fresh editable line item for an employee and frequency */
export function createDraftLineItem(employee, frequency, tenantSettings) {
  const effectiveFreq = frequency === 'offcycle' ? 'offcycle' : frequency;
  const regularHours = employee.payType === 'hourly' ? getStandardHours(effectiveFreq) : 0;
  const basePay = computeBasePayForPeriod(employee, effectiveFreq, regularHours);
  const dailyRate = getDailyRate(employee);
  const hourlyRate = getHourlyRate(employee);
  const holidayMultiplier = Number(employee.holidayPayMultiplier || tenantSettings?.holidayMultiplier || 1);
  const overtimeMultiplier = Number(employee.overtimeMultiplier || tenantSettings?.overtimeMultiplier || 1.5);
  const taxRate = Number(employee.taxRate ?? tenantSettings?.defaultTaxRate ?? 18);

  return computeLineItem({
    employeeId: employee.id,
    employeeCode: employee.code,
    employeeName: employee.fullName,
    designation: employee.designation,
    department: employee.department,
    payType: employee.payType,
    included: true,
    regularHours,
    basePay,
    dailyRate,
    hourlyRate,
    holidayDays: 0,
    holidayMultiplier,
    overtimeHours: 0,
    overtimeMultiplier,
    bonus: 0,
    taxRate,
    otherDeductions: 0,
    bankLast4: employee.bankLast4,
  });
}

/** Sum totals for a payroll run */
export function summarizeRun(items = []) {
  const active = items.filter((i) => i.included !== false);
  return active.reduce(
    (acc, item) => ({
      employeeCount: acc.employeeCount + 1,
      totalBase: roundMoney(acc.totalBase + (Number(item.basePay) || 0)),
      totalHoliday: roundMoney(acc.totalHoliday + (Number(item.holidayPay) || 0)),
      totalOvertime: roundMoney(acc.totalOvertime + (Number(item.overtimePay) || 0)),
      totalBonus: roundMoney(acc.totalBonus + (Number(item.bonus) || 0)),
      totalGross: roundMoney(acc.totalGross + (Number(item.grossPay) || 0)),
      totalTax: roundMoney(acc.totalTax + (Number(item.taxAmount) || 0)),
      totalDeductions: roundMoney(acc.totalDeductions + (Number(item.totalDeductions) || 0)),
      totalNet: roundMoney(acc.totalNet + (Number(item.netPay) || 0)),
    }),
    {
      employeeCount: 0,
      totalBase: 0,
      totalHoliday: 0,
      totalOvertime: 0,
      totalBonus: 0,
      totalGross: 0,
      totalTax: 0,
      totalDeductions: 0,
      totalNet: 0,
    }
  );
}

/** Compute suggested next pay date given default frequency and last run date */
export function computeNextPayDate(lastPayDate, frequency) {
  const base = lastPayDate ? new Date(`${lastPayDate}T00:00:00Z`) : new Date('2026-12-21T00:00:00Z');
  if (frequency === 'weekly') base.setUTCDate(base.getUTCDate() + 7);
  else if (frequency === 'biweekly') base.setUTCDate(base.getUTCDate() + 14);
  else if (frequency === 'semimonthly') base.setUTCDate(base.getUTCDate() + 15);
  else base.setUTCMonth(base.getUTCMonth() + 1);
  return base.toISOString().slice(0, 10);
}

/** Add days to an ISO date string */
export function addDays(isoDate, days) {
  const d = new Date(`${isoDate}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function quoteCsvText(value) {
  const text = value ?? '';
  // CSV quotes preserve field boundaries; the apostrophe marks formula-like cells as text.
  const needsTextPrefix = /^[\t\r\n]|^\s*[=+\-@＝＋－＠]/u.test(text);
  return `"${needsTextPrefix ? "'" : ''}${text.replace(/"/g, '""')}"`;
}

/** Export a payroll run to downloadable CSV */
export function downloadPayrollCsv(run, tenantName) {
  const headers = [
    'Employee Code',
    'Employee Name',
    'Designation',
    'Department',
    'Base Pay',
    'Holiday Days',
    'Holiday Pay',
    'Overtime Hours',
    'Overtime Pay',
    'Bonus',
    'Gross Pay',
    'Tax Withholding',
    'Other Deductions',
    'Net Pay',
    'Bank Account',
  ];
  const rows = (run.items || []).map((item) => [
    item.employeeCode,
    quoteCsvText(item.employeeName),
    quoteCsvText(item.designation),
    quoteCsvText(item.department),
    item.basePay.toFixed(2),
    item.holidayDays || 0,
    item.holidayPay.toFixed(2),
    item.overtimeHours || 0,
    item.overtimePay.toFixed(2),
    item.bonus.toFixed(2),
    item.grossPay.toFixed(2),
    item.taxAmount.toFixed(2),
    item.otherDeductions.toFixed(2),
    item.netPay.toFixed(2),
    `•••• ${item.bankLast4 || '0000'}`,
  ]);
  const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const slug = (tenantName || 'company').toLowerCase().replace(/[^a-z0-9]+/g, '-');
  link.href = url;
  link.download = `${slug}-payroll-${run.payDate}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
