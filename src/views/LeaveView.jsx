import React, { useState } from 'react';
import { Modal } from '../components/Modal';
import { IconPlus } from '../components/Icons';
import { formatCurrency, formatDate, getDailyRate } from '../utils/payrollCalc';

export function LeaveView({
  mode = 'admin',
  tenant,
  employees,
  currentEmployee,
  leaveRequests,
  onApproveLeave,
  onRejectLeave,
  onSubmitLeave,
}) {
  const currency = tenant.currency || 'USD';
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    employeeId: currentEmployee?.id || employees[0]?.id || '',
    type: 'Holiday Pay',
    startDate: '2026-12-28',
    endDate: '2026-12-29',
    days: 2,
    paid: true,
    reason: '',
  });

  const visibleRequests =
    mode === 'employee' && currentEmployee
      ? leaveRequests.filter((r) => r.employeeId === currentEmployee.id)
      : leaveRequests;

  const remainingForSelf = currentEmployee
    ? Math.max(0, (currentEmployee.holidayAllowance || 0) - (currentEmployee.holidayUsed || 0))
    : 0;

  function handleSubmit(e) {
    e.preventDefault();
    const targetEmp =
      mode === 'employee'
        ? currentEmployee
        : employees.find((emp) => emp.id === form.employeeId);
    if (!targetEmp) return;
    onSubmitLeave({
      employeeId: targetEmp.id,
      employeeName: targetEmp.fullName,
      type: form.type,
      startDate: form.startDate,
      endDate: form.endDate,
      days: Math.max(0.5, Number(form.days) || 1),
      paid: form.type !== 'Unpaid Leave',
      reason: form.reason.trim() || 'Requested via Paylite.',
    });
    setModalOpen(false);
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>{mode === 'employee' ? 'Holiday & Time Off' : 'Holiday Pay & Leave'}</h1>
          <p className="page-subtitle">
            {mode === 'employee'
              ? 'Check your remaining holiday pay balance and submit new requests.'
              : 'Review holiday pay requests and track employee annual balances.'}
          </p>
        </div>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => {
            setForm((prev) => ({ ...prev, employeeId: currentEmployee?.id || employees[0]?.id || '' }));
            setModalOpen(true);
          }}
        >
          <IconPlus size={15} />
          {mode === 'employee' ? 'Request time off' : 'Log holiday / leave'}
        </button>
      </div>

      {mode === 'employee' && currentEmployee && (
        <div className="metrics-grid three">
          <div className="metric-card">
            <div className="metric-label">Annual holiday allowance</div>
            <div className="metric-value">{currentEmployee.holidayAllowance} days</div>
          </div>
          <div className="metric-card">
            <div className="metric-label">Used this year</div>
            <div className="metric-value">{currentEmployee.holidayUsed} days</div>
          </div>
          <div className="metric-card">
            <div className="metric-label">Remaining balance</div>
            <div className="metric-value" style={{ color: 'var(--accent)' }}>{remainingForSelf} days</div>
            <div className="metric-foot">
              Holiday pay rate: {currentEmployee.holidayPayMultiplier}x ({formatCurrency(getDailyRate(currentEmployee) * currentEmployee.holidayPayMultiplier, currency)}/day)
            </div>
          </div>
        </div>
      )}

      <div className={mode === 'admin' ? 'split-grid' : 'stack'}>
        <section className="card">
          <div className="card-header">
            <h3>{mode === 'employee' ? 'My requests' : 'Requests log'}</h3>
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
                {visibleRequests.map((req) => (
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
                    <td className="tabular text-muted">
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
                      <td className="text-right">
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
                {visibleRequests.length === 0 && (
                  <tr>
                    <td colSpan={6} style={{ textAlign: 'center', padding: 28, color: 'var(--ink-tertiary)' }}>
                      No holiday or time-off requests recorded yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        {mode === 'admin' && (
          <section className="card">
            <div className="card-header">
              <h3>Team holiday balances</h3>
            </div>
            <div className="simple-list">
              {employees
                .filter((e) => e.status !== 'Inactive' && e.holidayAllowance > 0)
                .map((emp) => {
                  const left = Math.max(0, emp.holidayAllowance - emp.holidayUsed);
                  const pct = Math.min(100, Math.round((emp.holidayUsed / emp.holidayAllowance) * 100));
                  return (
                    <div key={emp.id} className="simple-list-row" style={{ flexDirection: 'column', alignItems: 'stretch', gap: 6 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                        <span style={{ fontWeight: 500 }}>{emp.fullName}</span>
                        <span className="tabular text-muted">{left} / {emp.holidayAllowance} days left</span>
                      </div>
                      <div className="progress-track">
                        <div className="progress-fill" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
            </div>
          </section>
        )}
      </div>

      {modalOpen && (
        <Modal
          title={mode === 'employee' ? 'Request holiday or leave' : 'Record holiday pay / leave'}
          subtitle="Approved paid holidays automatically deduct from the employee's annual balance."
          onClose={() => setModalOpen(false)}
          footer={
            <>
              <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>
                Cancel
              </button>
              <button type="submit" form="leave-form" className="btn btn-primary">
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
                  onChange={(e) => setForm((p) => ({ ...p, employeeId: e.target.value }))}
                >
                  {employees.filter((e) => e.status !== 'Inactive').map((emp) => (
                    <option key={emp.id} value={emp.id}>
                      {emp.fullName} ({emp.designation})
                    </option>
                  ))}
                </select>
              </div>
            )}
            <div className="field">
              <label htmlFor="leave-type">Leave type</label>
              <select
                id="leave-type"
                className="select"
                value={form.type}
                onChange={(e) => setForm((p) => ({ ...p, type: e.target.value }))}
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
                max="30"
                step="0.5"
                value={form.days}
                onChange={(e) => setForm((p) => ({ ...p, days: e.target.value }))}
              />
            </div>
            <div className="field">
              <label htmlFor="leave-start">Start date</label>
              <input
                id="leave-start"
                className="input"
                type="date"
                value={form.startDate}
                onChange={(e) => setForm((p) => ({ ...p, startDate: e.target.value }))}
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
          </form>
        </Modal>
      )}
    </div>
  );
}
