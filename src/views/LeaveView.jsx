import React, { useMemo, useState } from 'react';
import { Modal } from '../components/Modal';
import { IconPlus } from '../components/Icons';
import {
  CURRENT_LEAVE_YEAR,
  DAY_OPTIONS,
  LEAVE_PAGE_SIZE,
  MONTH_OPTIONS,
  getAvailableLeaveYears,
  getEmployeeYearBalance,
  getFilteredVacationDays,
  getLeaveYear,
  matchesDateFilter,
  paginate,
} from '../utils/leaveUtils';
import { formatCurrency, formatDate, getDailyRate } from '../utils/payrollCalc';

function PaginationBar({ pagination, onPageChange, label = 'rows' }) {
  if (pagination.totalItems === 0) return null;
  const pages = Array.from({ length: pagination.totalPages }, (_, i) => i + 1);
  return (
    <div className="pagination-bar">
      <span className="pagination-meta">
        Showing <strong className="tabular">{pagination.startDisplay}–{pagination.endDisplay}</strong> of{' '}
        <strong className="tabular">{pagination.totalItems}</strong> {label}
      </span>
      {pagination.totalPages > 1 && (
        <div className="pagination-controls" role="navigation" aria-label={`Pagination for ${label}`}>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            disabled={pagination.currentPage <= 1}
            onClick={() => onPageChange(pagination.currentPage - 1)}
          >
            Previous
          </button>
          {pages.map((p) => (
            <button
              key={p}
              type="button"
              className={`btn btn-sm ${p === pagination.currentPage ? 'btn-primary' : 'btn-ghost'}`}
              aria-current={p === pagination.currentPage ? 'page' : undefined}
              onClick={() => onPageChange(p)}
            >
              {p}
            </button>
          ))}
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            disabled={pagination.currentPage >= pagination.totalPages}
            onClick={() => onPageChange(pagination.currentPage + 1)}
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
}

export function LeaveView({
  mode = 'admin',
  tenant,
  employees,
  currentEmployee,
  leaveRequests,
  onApproveLeave,
  onRejectLeave,
  onSubmitLeave,
  onSetCarryForward,
}) {
  const currency = tenant.currency || 'USD';

  // Requests log filters + pagination
  const [logYear, setLogYear] = useState('all');
  const [logMonth, setLogMonth] = useState('all');
  const [logDay, setLogDay] = useState('all');
  const [logStatus, setLogStatus] = useState('all');
  const [logPage, setLogPage] = useState(1);

  // Team holiday balances filters + pagination
  const [balYear, setBalYear] = useState(String(CURRENT_LEAVE_YEAR));
  const [balMonth, setBalMonth] = useState('all');
  const [balDay, setBalDay] = useState('all');
  const [balPage, setBalPage] = useState(1);

  // Request modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [formError, setFormError] = useState('');
  const [form, setForm] = useState({
    employeeId: currentEmployee?.id || employees[0]?.id || '',
    type: 'Holiday Pay',
    startDate: '2026-12-28',
    endDate: '2026-12-29',
    days: 2,
    reason: '',
  });

  // Carry-forward modal state (admin/HR only)
  const [cfEmployeeId, setCfEmployeeId] = useState(null);
  const [cfDays, setCfDays] = useState('0');
  const [cfNote, setCfNote] = useState('');
  const [cfError, setCfError] = useState('');

  // Base scoped requests
  const baseRequests = useMemo(() => {
    const list =
      mode === 'admin'
        ? leaveRequests
        : leaveRequests.filter((r) => currentEmployee && r.employeeId === currentEmployee.id);
    return [...list].sort((a, b) => (b.startDate || '').localeCompare(a.startDate || ''));
  }, [mode, currentEmployee, leaveRequests]);

  const availableYears = useMemo(
    () => getAvailableLeaveYears(baseRequests, employees),
    [baseRequests, employees]
  );

  // Filtered + paginated requests log
  const filteredRequests = useMemo(() => {
    return baseRequests.filter((req) => {
      if (logStatus !== 'all' && req.status !== logStatus) return false;
      return matchesDateFilter(req, { year: logYear, month: logMonth, day: logDay });
    });
  }, [baseRequests, logYear, logMonth, logDay, logStatus]);

  const logPagination = useMemo(
    () => paginate(filteredRequests, logPage, LEAVE_PAGE_SIZE),
    [filteredRequests, logPage]
  );

  const hasLogFilters = logYear !== 'all' || logMonth !== 'all' || logDay !== 'all' || logStatus !== 'all';

  // Team holiday balances rows (active & on-leave staff)
  const activeEmployees = useMemo(
    () => employees.filter((e) => e.status !== 'Inactive'),
    [employees]
  );

  const balanceYearNum = Number(balYear) || CURRENT_LEAVE_YEAR;
  const hasBalSubFilter = balMonth !== 'all' || balDay !== 'all';

  const balanceRows = useMemo(() => {
    return activeEmployees.map((emp) => {
      const yearSummary = getEmployeeYearBalance(emp, leaveRequests, balanceYearNum);
      const filteredTaken = hasBalSubFilter
        ? getFilteredVacationDays(emp.id, leaveRequests, {
            year: balYear,
            month: balMonth,
            day: balDay,
          })
        : yearSummary.usedDays;
      const prevSummary = getEmployeeYearBalance(emp, leaveRequests, balanceYearNum - 1);
      return {
        employee: emp,
        ...yearSummary,
        filteredTaken,
        prevRemaining: prevSummary.remainingDays,
      };
    });
  }, [activeEmployees, leaveRequests, balanceYearNum, balYear, balMonth, balDay, hasBalSubFilter]);

  const balancePagination = useMemo(
    () => paginate(balanceRows, balPage, LEAVE_PAGE_SIZE),
    [balanceRows, balPage]
  );

  // Employee self-service current-year summary & selected-form-year summary
  const selfCurrentSummary = useMemo(
    () => getEmployeeYearBalance(currentEmployee, leaveRequests, CURRENT_LEAVE_YEAR),
    [currentEmployee, leaveRequests]
  );

  const formTargetEmployee =
    mode === 'employee'
      ? currentEmployee
      : employees.find((emp) => emp.id === form.employeeId) || null;
  const formYear = getLeaveYear(form.startDate, CURRENT_LEAVE_YEAR);
  const formBalance = useMemo(
    () => getEmployeeYearBalance(formTargetEmployee, leaveRequests, formYear),
    [formTargetEmployee, leaveRequests, formYear]
  );
  const isPaidLeaveType = form.type !== 'Unpaid Leave';
  const requestedDaysNum = Number(form.days) || 0;
  const employeeZeroPaidLeft = mode === 'employee' && isPaidLeaveType && formBalance.availableToApply <= 0;
  const employeeExceedsBalance =
    mode === 'employee' && isPaidLeaveType && formBalance.availableToApply > 0 && requestedDaysNum > formBalance.availableToApply;

  // Carry-forward modal derived data
  const cfEmployee = useMemo(
    () => employees.find((e) => e.id === cfEmployeeId) || null,
    [employees, cfEmployeeId]
  );
  const cfPrevSummary = useMemo(
    () => getEmployeeYearBalance(cfEmployee, leaveRequests, balanceYearNum - 1),
    [cfEmployee, leaveRequests, balanceYearNum]
  );
  const cfCurrSummary = useMemo(
    () => getEmployeeYearBalance(cfEmployee, leaveRequests, balanceYearNum),
    [cfEmployee, leaveRequests, balanceYearNum]
  );

  function openRequestModal() {
    setFormError('');
    const defaultEmpId = currentEmployee?.id || activeEmployees[0]?.id || '';
    const selfZero = mode === 'employee' && selfCurrentSummary.availableToApply <= 0;
    setForm({
      employeeId: defaultEmpId,
      type: selfZero ? 'Holiday Pay' : 'Holiday Pay',
      startDate: '2026-12-28',
      endDate: '2026-12-29',
      days: selfZero ? 1 : Math.min(2, Math.max(0.5, selfCurrentSummary.availableToApply || 1)),
      reason: '',
    });
    setModalOpen(true);
  }

  function handleSubmit(e) {
    e.preventDefault();
    setFormError('');
    if (!formTargetEmployee) return;

    const daysVal = Number(form.days);
    if (!Number.isFinite(daysVal) || daysVal <= 0) {
      setFormError('Please enter a valid number of days (at least 0.5).');
      return;
    }

    if (mode === 'employee' && isPaidLeaveType) {
      if (formBalance.availableToApply <= 0) {
        setFormError(
          `You have 0 paid leave days available for ${formYear}. You cannot submit a paid leave request.`
        );
        return;
      }
      if (daysVal > formBalance.availableToApply) {
        setFormError(
          `You only have ${formBalance.availableToApply} paid leave day(s) remaining for ${formYear}. Please reduce your request or select Unpaid Leave.`
        );
        return;
      }
    }

    const res = onSubmitLeave({
      employeeId: formTargetEmployee.id,
      employeeName: formTargetEmployee.fullName,
      type: form.type,
      startDate: form.startDate,
      endDate: form.endDate || form.startDate,
      days: daysVal,
      paid: isPaidLeaveType,
      reason: form.reason.trim() || 'Requested via Paylite.',
    });

    if (res && res.ok === false) {
      setFormError(res.error);
      return;
    }

    setModalOpen(false);
    setLogPage(1);
  }

  function openCarryForward(emp) {
    const existingCf = emp.carryForwardByYear?.[balanceYearNum] ?? 0;
    const prev = getEmployeeYearBalance(emp, leaveRequests, balanceYearNum - 1);
    setCfEmployeeId(emp.id);
    setCfDays(String(existingCf > 0 ? existingCf : Math.min(prev.remainingDays, prev.remainingDays)));
    setCfNote('');
    setCfError('');
  }

  function handleCarryForwardSubmit(e) {
    e.preventDefault();
    if (!cfEmployee) return;
    setCfError('');
    const daysVal = Number(cfDays);
    if (!Number.isFinite(daysVal) || daysVal < 0) {
      setCfError('Carry-forward days must be 0 or greater.');
      return;
    }
    if (daysVal > cfPrevSummary.remainingDays) {
      setCfError(
        `Cannot carry forward more than ${cfPrevSummary.remainingDays} remaining day(s) from ${balanceYearNum - 1}.`
      );
      return;
    }
    onSetCarryForward?.(cfEmployee.id, balanceYearNum, daysVal, cfNote.trim());
    setCfEmployeeId(null);
  }

  function clearLogFilters() {
    setLogYear('all');
    setLogMonth('all');
    setLogDay('all');
    setLogStatus('all');
    setLogPage(1);
  }

  function clearBalSubFilters() {
    setBalMonth('all');
    setBalDay('all');
    setBalPage(1);
  }

  if (mode === 'employee' && !currentEmployee) {
    return (
      <div className="empty-state card">
        <h3>Profile not linked</h3>
        <p>Please contact your workspace administrator about your employee profile.</p>
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>{mode === 'employee' ? 'Holiday & Time Off' : 'Holiday Pay & Leave'}</h1>
          <p className="page-subtitle">
            {mode === 'employee'
              ? `Check your ${CURRENT_LEAVE_YEAR} holiday pay balance and submit new requests.`
              : 'Review holiday requests, track yearly vacations taken, and manage carry-forward days.'}
          </p>
        </div>
        <button type="button" className="btn btn-primary" onClick={openRequestModal}>
          <IconPlus size={15} />
          {mode === 'employee' ? 'Request time off' : 'Log holiday / leave'}
        </button>
      </div>

      {mode === 'employee' && currentEmployee && (
        <>
          {selfCurrentSummary.availableToApply <= 0 && (
            <div className="notice danger" role="alert" style={{ marginBottom: 16 }}>
              <span>
                <strong>No paid leave available for {CURRENT_LEAVE_YEAR}:</strong> You have 0 remaining days available
                {selfCurrentSummary.pendingDays > 0 ? ` (${selfCurrentSummary.pendingDays} day(s) currently pending approval)` : ''}.
                Paid holiday requests are blocked until your next annual allowance or HR carry-forward is applied.
              </span>
            </div>
          )}

          <div className="metrics-grid">
            <div className="metric-card">
              <div className="metric-label">{CURRENT_LEAVE_YEAR} allowed holidays</div>
              <div className="metric-value">{selfCurrentSummary.totalAllowed} days</div>
              <div className="metric-foot">
                {selfCurrentSummary.baseAllowance} annual
                {selfCurrentSummary.carryForward > 0 ? ` + ${selfCurrentSummary.carryForward} carry forward` : ''}
              </div>
            </div>
            <div className="metric-card">
              <div className="metric-label">Vacations taken ({CURRENT_LEAVE_YEAR})</div>
              <div className="metric-value">{selfCurrentSummary.usedDays} days</div>
              <div className="metric-foot">Approved paid leave</div>
            </div>
            <div className="metric-card">
              <div className="metric-label">Pending approval</div>
              <div className="metric-value">{selfCurrentSummary.pendingDays} days</div>
              <div className="metric-foot">Reserved from balance</div>
            </div>
            <div className="metric-card">
              <div className="metric-label">Available to apply</div>
              <div
                className="metric-value"
                style={{ color: selfCurrentSummary.availableToApply <= 0 ? 'var(--danger-ink)' : 'var(--accent)' }}
              >
                {selfCurrentSummary.availableToApply} days
              </div>
              <div className="metric-foot">
                Holiday rate: {currentEmployee.holidayPayMultiplier}x ({formatCurrency(getDailyRate(currentEmployee) * currentEmployee.holidayPayMultiplier, currency)}/day)
              </div>
            </div>
          </div>
        </>
      )}

      <div className="stack">
        {/* Requests Log with Day / Month / Year filters + Pagination */}
        <section className="card">
          <div className="table-toolbar">
            <div>
              <h3>{mode === 'employee' ? 'My requests' : 'Holiday & leave log'}</h3>
              <p className="cell-sub">Filter by day, month, year, or status · 10 rows per page</p>
            </div>
            <div className="toolbar-filters">
              <select
                aria-label="Filter leave log by year"
                className="select filter-select"
                value={logYear}
                onChange={(e) => { setLogYear(e.target.value); setLogPage(1); }}
              >
                <option value="all">All years</option>
                {availableYears.map((yr) => (
                  <option key={yr} value={String(yr)}>
                    {yr}{yr === CURRENT_LEAVE_YEAR ? ' (Current)' : ''}
                  </option>
                ))}
              </select>
              <select
                aria-label="Filter leave log by month"
                className="select filter-select"
                value={logMonth}
                onChange={(e) => { setLogMonth(e.target.value); setLogPage(1); }}
              >
                <option value="all">All months</option>
                {MONTH_OPTIONS.map((m) => (
                  <option key={m.value} value={m.value}>{m.label}</option>
                ))}
              </select>
              <select
                aria-label="Filter leave log by day"
                className="select filter-select"
                value={logDay}
                onChange={(e) => { setLogDay(e.target.value); setLogPage(1); }}
              >
                <option value="all">All days</option>
                {DAY_OPTIONS.map((d) => (
                  <option key={d.value} value={d.value}>Day {d.label}</option>
                ))}
              </select>
              <select
                aria-label="Filter leave log by status"
                className="select filter-select"
                value={logStatus}
                onChange={(e) => { setLogStatus(e.target.value); setLogPage(1); }}
              >
                <option value="all">All statuses</option>
                <option value="Pending">Pending</option>
                <option value="Approved">Approved</option>
                <option value="Declined">Declined</option>
              </select>
              {hasLogFilters && (
                <button type="button" className="btn btn-ghost btn-sm" onClick={clearLogFilters}>
                  Clear
                </button>
              )}
            </div>
          </div>

          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  {mode === 'admin' && <th>Employee</th>}
                  <th>Type</th>
                  <th>Dates</th>
                  <th className="text-right">Days</th>
                  <th>Status</th>
                  {mode === 'admin' && <th className="text-right">Action</th>}
                </tr>
              </thead>
              <tbody>
                {logPagination.pageItems.map((req) => (
                  <tr key={req.id}>
                    {mode === 'admin' && (
                      <td>
                        <div className="cell-title">{req.employeeName}</div>
                        <div className="cell-sub">{req.reason}</div>
                      </td>
                    )}
                    <td>
                      <div className="cell-title">{req.type}</div>
                      {mode === 'employee' && <div className="cell-sub">{req.reason}</div>}
                    </td>
                    <td className="tabular text-muted" style={{ whiteSpace: 'nowrap' }}>
                      {formatDate(req.startDate)}
                      {req.endDate && req.endDate !== req.startDate ? ` – ${formatDate(req.endDate)}` : ''}
                    </td>
                    <td className="text-right tabular">{req.days}</td>
                    <td>
                      <span
                        className={`badge ${
                          req.status === 'Approved'
                            ? 'badge-success'
                            : req.status === 'Declined'
                            ? 'badge-danger'
                            : 'badge-warning'
                        }`}
                      >
                        {req.status}
                      </span>
                    </td>
                    {mode === 'admin' && (
                      <td className="text-right" style={{ whiteSpace: 'nowrap' }}>
                        {req.status === 'Pending' ? (
                          <div className="cell-actions">
                            <button type="button" className="btn btn-primary btn-sm" onClick={() => onApproveLeave(req.id)}>
                              Approve
                            </button>
                            <button type="button" className="btn btn-secondary btn-sm" onClick={() => onRejectLeave(req.id)}>
                              Decline
                            </button>
                          </div>
                        ) : (
                          <span className="text-subtle" style={{ fontSize: 12 }}>Resolved</span>
                        )}
                      </td>
                    )}
                  </tr>
                ))}
                {logPagination.pageItems.length === 0 && (
                  <tr>
                    <td colSpan={6} style={{ textAlign: 'center', padding: 28, color: 'var(--ink-tertiary)' }}>
                      {hasLogFilters
                        ? 'No holiday or leave entries match the selected filters.'
                        : 'No holiday or time-off requests recorded yet.'}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <PaginationBar pagination={logPagination} onPageChange={setLogPage} label="requests" />
        </section>

        {/* Team Holiday Balances (Company Admin & HR Manager) */}
        {mode === 'admin' && (
          <section className="card">
            <div className="table-toolbar">
              <div>
                <h3>Team holiday balances</h3>
                <p className="cell-sub">
                  Showing allowed holidays for <strong>{balanceYearNum}</strong>
                  {balanceYearNum === CURRENT_LEAVE_YEAR ? ' (current year)' : ''} and carry forward from {balanceYearNum - 1}
                </p>
              </div>
              <div className="toolbar-filters">
                <select
                  aria-label="Filter team holiday balance by year"
                  className="select filter-select"
                  value={balYear}
                  onChange={(e) => { setBalYear(e.target.value); setBalPage(1); }}
                >
                  {availableYears.map((yr) => (
                    <option key={yr} value={String(yr)}>
                      {yr}{yr === CURRENT_LEAVE_YEAR ? ' (Current year)' : ''}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Filter vacations taken by month"
                  className="select filter-select"
                  value={balMonth}
                  onChange={(e) => { setBalMonth(e.target.value); setBalPage(1); }}
                >
                  <option value="all">All months</option>
                  {MONTH_OPTIONS.map((m) => (
                    <option key={m.value} value={m.value}>{m.label}</option>
                  ))}
                </select>
                <select
                  aria-label="Filter vacations taken by day"
                  className="select filter-select"
                  value={balDay}
                  onChange={(e) => { setBalDay(e.target.value); setBalPage(1); }}
                >
                  <option value="all">All days</option>
                  {DAY_OPTIONS.map((d) => (
                    <option key={d.value} value={d.value}>Day {d.label}</option>
                  ))}
                </select>
                {hasBalSubFilter && (
                  <button type="button" className="btn btn-ghost btn-sm" onClick={clearBalSubFilters}>
                    Clear
                  </button>
                )}
              </div>
            </div>

            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Employee</th>
                    <th className="text-right">Allowed ({balanceYearNum})</th>
                    <th className="text-right">Carry Forward</th>
                    <th className="text-right">Total Pool</th>
                    <th className="text-right">
                      {hasBalSubFilter ? 'Taken (Filtered)' : `Taken (${balanceYearNum})`}
                    </th>
                    <th style={{ minWidth: 170 }}>Remaining ({balanceYearNum})</th>
                    <th className="text-right">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {balancePagination.pageItems.map((row) => {
                    const pct =
                      row.totalAllowed > 0
                        ? Math.min(100, Math.round((row.usedDays / row.totalAllowed) * 100))
                        : 0;
                    const noBalance = row.totalAllowed > 0 && row.remainingDays <= 0;
                    return (
                      <tr key={row.employee.id}>
                        <td>
                          <div className="cell-title">{row.employee.fullName}</div>
                          <div className="cell-sub">{row.employee.designation} · {row.employee.employmentType}</div>
                        </td>
                        <td className="text-right tabular">{row.baseAllowance} d</td>
                        <td className="text-right tabular">
                          {row.carryForward > 0 ? (
                            <span className="badge badge-accent">+{row.carryForward} d</span>
                          ) : (
                            <span className="text-subtle">0 d</span>
                          )}
                        </td>
                        <td className="text-right tabular" style={{ fontWeight: 500 }}>{row.totalAllowed} d</td>
                        <td className="text-right tabular">
                          {row.filteredTaken} d
                          {hasBalSubFilter && row.usedDays !== row.filteredTaken && (
                            <div className="cell-sub">{row.usedDays} d full year</div>
                          )}
                        </td>
                        <td>
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, marginBottom: 5 }}>
                            <span
                              className="tabular"
                              style={{
                                fontWeight: 600,
                                color: noBalance ? 'var(--danger-ink)' : 'var(--ink)',
                              }}
                            >
                              {row.remainingDays} d left
                            </span>
                            {row.pendingDays > 0 && (
                              <span className="text-warning tabular">{row.pendingDays} pending</span>
                            )}
                          </div>
                          <div className="progress-track">
                            <div
                              className={`progress-fill ${noBalance ? 'danger' : pct >= 80 ? 'warning' : ''}`}
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                        </td>
                        <td className="text-right" style={{ whiteSpace: 'nowrap' }}>
                          {row.baseAllowance > 0 ? (
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              onClick={() => openCarryForward(row.employee)}
                            >
                              Set carry forward
                            </button>
                          ) : (
                            <span className="text-subtle" style={{ fontSize: 12 }}>N/A</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                  {balancePagination.pageItems.length === 0 && (
                    <tr>
                      <td colSpan={7} style={{ textAlign: 'center', padding: 28, color: 'var(--ink-tertiary)' }}>
                        No employees found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            <PaginationBar pagination={balancePagination} onPageChange={setBalPage} label="employees" />
          </section>
        )}
      </div>

      {/* Request / Log Holiday Modal */}
      {modalOpen && (
        <Modal
          title={mode === 'employee' ? 'Request holiday or leave' : 'Record holiday pay / leave'}
          subtitle={
            mode === 'employee'
              ? 'Paid leave requests cannot exceed your remaining balance for the selected year.'
              : "Approved paid holidays automatically deduct from the employee's annual balance."
          }
          onClose={() => setModalOpen(false)}
          footer={
            <>
              <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>
                Cancel
              </button>
              <button
                type="submit"
                form="leave-form"
                className="btn btn-primary"
                disabled={employeeZeroPaidLeft || employeeExceedsBalance}
              >
                Submit request
              </button>
            </>
          }
        >
          <form id="leave-form" className="form-grid" onSubmit={handleSubmit}>
            {mode === 'admin' && (
              <div className="field span-2">
                <label htmlFor="leave-emp">Employee</label>
                <select
                  id="leave-emp"
                  className="select"
                  value={form.employeeId}
                  onChange={(e) => {
                    setForm((p) => ({ ...p, employeeId: e.target.value }));
                    setFormError('');
                  }}
                >
                  {activeEmployees.map((emp) => (
                    <option key={emp.id} value={emp.id}>
                      {emp.fullName} ({emp.designation})
                    </option>
                  ))}
                </select>
              </div>
            )}

            {isPaidLeaveType && formTargetEmployee && (
              <div
                className={`notice span-2 ${
                  formBalance.availableToApply <= 0 ? 'danger' : 'accent'
                }`}
                role={formBalance.availableToApply <= 0 ? 'alert' : undefined}
              >
                <span>
                  {formBalance.availableToApply <= 0 ? (
                    <>
                      <strong>0 leaves available for {formYear}.</strong>{' '}
                      {mode === 'employee'
                        ? 'You cannot apply for paid leave without remaining balance. Select Unpaid Leave or contact HR.'
                        : `${formTargetEmployee.fullName} has exhausted their ${formYear} paid balance.`}
                    </>
                  ) : (
                    <>
                      Available paid balance for <strong>{formYear}</strong>:{' '}
                      <strong className="tabular">{formBalance.availableToApply} day(s)</strong>
                      {formBalance.carryForward > 0 ? ` (includes +${formBalance.carryForward} carry forward)` : ''}
                      {formBalance.pendingDays > 0 ? ` · ${formBalance.pendingDays} pending` : ''}
                    </>
                  )}
                </span>
              </div>
            )}

            <div className="field">
              <label htmlFor="leave-type">Leave type</label>
              <select
                id="leave-type"
                className="select"
                value={form.type}
                onChange={(e) => {
                  setForm((p) => ({ ...p, type: e.target.value }));
                  setFormError('');
                }}
              >
                <option value="Holiday Pay">Holiday Pay</option>
                <option value="Paid Time Off">Paid Time Off</option>
                <option value="Sick Leave">Sick Leave</option>
                <option value="Unpaid Leave">Unpaid Leave</option>
              </select>
            </div>
            <div className="field">
              <label htmlFor="leave-days">Total days</label>
              <input
                id="leave-days"
                className="input tabular"
                type="number"
                min="0.5"
                max="60"
                step="0.5"
                value={form.days}
                onChange={(e) => {
                  setForm((p) => ({ ...p, days: e.target.value }));
                  setFormError('');
                }}
              />
              {isPaidLeaveType && mode === 'employee' && (
                <span className="field-hint tabular">
                  Max allowed: {formBalance.availableToApply} day(s) for {formYear}
                </span>
              )}
            </div>
            <div className="field">
              <label htmlFor="leave-start">Start date</label>
              <input
                id="leave-start"
                className="input"
                type="date"
                value={form.startDate}
                onChange={(e) => {
                  setForm((p) => ({ ...p, startDate: e.target.value }));
                  setFormError('');
                }}
              />
            </div>
            <div className="field">
              <label htmlFor="leave-end">End date</label>
              <input
                id="leave-end"
                className="input"
                type="date"
                value={form.endDate}
                onChange={(e) => setForm((p) => ({ ...p, endDate: e.target.value }))}
              />
            </div>
            <div className="field span-2">
              <label htmlFor="leave-reason">Notes / reason</label>
              <textarea
                id="leave-reason"
                className="textarea"
                value={form.reason}
                onChange={(e) => setForm((p) => ({ ...p, reason: e.target.value }))}
                placeholder="Optional context for HR..."
              />
            </div>

            {(formError || employeeZeroPaidLeft || employeeExceedsBalance) && (
              <div className="field-error span-2" role="alert">
                {formError ||
                  (employeeZeroPaidLeft
                    ? `You have 0 paid leave days available for ${formYear}. You cannot submit a paid leave request.`
                    : `Requested ${requestedDaysNum} day(s) exceeds your available balance of ${formBalance.availableToApply} day(s) for ${formYear}.`)}
              </div>
            )}
          </form>
        </Modal>
      )}

      {/* Carry Forward Modal (Admin & HR only) */}
      {mode === 'admin' && cfEmployee && (
        <Modal
          title={`Carry forward days · ${cfEmployee.fullName}`}
          subtitle={`Move unused remaining balance from ${balanceYearNum - 1} into ${balanceYearNum}.`}
          onClose={() => setCfEmployeeId(null)}
          footer={
            <>
              <button type="button" className="btn btn-secondary" onClick={() => setCfEmployeeId(null)}>
                Cancel
              </button>
              <button type="submit" form="carry-forward-form" className="btn btn-primary">
                Save carry forward
              </button>
            </>
          }
        >
          <form id="carry-forward-form" className="stack" onSubmit={handleCarryForwardSubmit}>
            <div className="metrics-grid three" style={{ marginBottom: 0 }}>
              <div className="metric-card" style={{ padding: '14px 16px' }}>
                <div className="metric-label">{balanceYearNum - 1} allowed</div>
                <div className="metric-value" style={{ fontSize: 20 }}>{cfPrevSummary.totalAllowed} d</div>
              </div>
              <div className="metric-card" style={{ padding: '14px 16px' }}>
                <div className="metric-label">{balanceYearNum - 1} taken</div>
                <div className="metric-value" style={{ fontSize: 20 }}>{cfPrevSummary.usedDays} d</div>
              </div>
              <div className="metric-card" style={{ padding: '14px 16px' }}>
                <div className="metric-label">{balanceYearNum - 1} remaining</div>
                <div
                  className="metric-value"
                  style={{
                    fontSize: 20,
                    color: cfPrevSummary.remainingDays > 0 ? 'var(--accent)' : 'var(--ink-tertiary)',
                  }}
                >
                  {cfPrevSummary.remainingDays} d
                </div>
              </div>
            </div>

            {cfPrevSummary.remainingDays <= 0 && (
              <div className="notice warning">
                <span>
                  {cfEmployee.fullName} has <strong>0 remaining days</strong> from {balanceYearNum - 1}, so no balance is available to carry forward into {balanceYearNum}.
                </span>
              </div>
            )}

            <div className="field">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <label htmlFor="cf-days">Days to carry forward into {balanceYearNum}</label>
                {cfPrevSummary.remainingDays > 0 && (
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    style={{ padding: '2px 6px' }}
                    onClick={() => { setCfDays(String(cfPrevSummary.remainingDays)); setCfError(''); }}
                  >
                    Use full {cfPrevSummary.remainingDays} d
                  </button>
                )}
              </div>
              <input
                id="cf-days"
                className="input tabular"
                type="number"
                min="0"
                max={cfPrevSummary.remainingDays}
                step="0.5"
                value={cfDays}
                onChange={(e) => { setCfDays(e.target.value); setCfError(''); }}
              />
              <span className="field-hint tabular">
                New {balanceYearNum} total allowed: {cfCurrSummary.baseAllowance} base + {Math.max(0, Number(cfDays) || 0)} carry forward ={' '}
                <strong>{cfCurrSummary.baseAllowance + Math.max(0, Number(cfDays) || 0)} days</strong>
              </span>
            </div>

            <div className="field">
              <label htmlFor="cf-note">Policy note (optional)</label>
              <input
                id="cf-note"
                className="input"
                value={cfNote}
                onChange={(e) => setCfNote(e.target.value)}
                placeholder="e.g. Approved year-end rollover per handbook"
              />
            </div>

            {cfError && <div className="field-error" role="alert">{cfError}</div>}
          </form>
        </Modal>
      )}
    </div>
  );
}
