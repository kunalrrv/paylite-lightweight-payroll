import React from 'react';
import { getPlanById } from '../services/store';
import {
  FREQUENCIES,
  computeNextPayDate,
  formatCurrency,
  formatCurrencyCompact,
  formatDate,
} from '../utils/payrollCalc';
import { IconArrowRight, IconPlus } from '../components/Icons';

export function OverviewView({
  tenant,
  employees,
  payrollRuns,
  leaveRequests,
  onNavigate,
  onStartPayroll,
  onApproveLeave,
  onRejectLeave,
}) {
  const currency = tenant.currency || 'USD';
  const plan = getPlanById(tenant.planId);
  const activeEmployees = employees.filter((e) => e.status !== 'Inactive');
  const paidRuns = [...payrollRuns]
    .filter((r) => r.status === 'Paid')
    .sort((a, b) => a.payDate.localeCompare(b.payDate));
  const draftRuns = payrollRuns.filter((r) => r.status === 'Draft');
  const lastPaid = paidRuns[paidRuns.length - 1];
  const nextPayDate = computeNextPayDate(lastPaid?.payDate, tenant.settings.defaultFrequency);
  const pendingLeaves = leaveRequests.filter((l) => l.status === 'Pending');

  const chartRuns = paidRuns.slice(-5);
  const maxGross = Math.max(...chartRuns.map((r) => r.summary.totalGross), 1);

  const freqLabel = FREQUENCIES[tenant.settings.defaultFrequency]?.label || tenant.settings.defaultFrequency;
  const seatPct = Math.min(100, Math.round((activeEmployees.length / plan.maxEmployees) * 100));

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>{tenant.name}</h1>
          <p className="page-subtitle">
            {freqLabel} pay schedule · {tenant.settings.payDayLabel || 'On-demand payroll ready'}
          </p>
        </div>
        <div className="header-actions">
          <button type="button" className="btn btn-secondary" onClick={() => onNavigate('employees')}>
            Manage employees
          </button>
          <button type="button" className="btn btn-primary" onClick={onStartPayroll}>
            <IconPlus size={15} />
            Run payroll
          </button>
        </div>
      </div>

      {draftRuns.length > 0 && (
        <div className="notice warning" style={{ marginBottom: 18 }}>
          <span>
            <strong>{draftRuns[0].label}</strong> is saved as a draft ({formatCurrency(draftRuns[0].summary.totalNet, currency)} net for {draftRuns[0].summary.employeeCount} employees).
          </span>
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => onNavigate('payroll')}>
            Review &amp; process
          </button>
        </div>
      )}

      <div className="metrics-grid">
        <div className="metric-card">
          <div className="metric-label">Active employees</div>
          <div className="metric-value">{activeEmployees.length}</div>
          <div className="metric-foot">
            {seatPct}% of {plan.maxEmployees} {plan.name} seats used
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-label">Last gross payroll</div>
          <div className="metric-value">
            {lastPaid ? formatCurrencyCompact(lastPaid.summary.totalGross, currency) : '—'}
          </div>
          <div className="metric-foot">
            {lastPaid ? `Paid ${formatDate(lastPaid.payDate)}` : 'No completed runs yet'}
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-label">Next scheduled pay date</div>
          <div className="metric-value" style={{ fontSize: 22 }}>
            {formatDate(nextPayDate)}
          </div>
          <div className="metric-foot">
            {draftRuns.length > 0 ? 'Draft run ready for review' : 'Or run off-cycle anytime'}
          </div>
        </div>

        <div className="metric-card">
          <div className="metric-label">Pending holiday requests</div>
          <div className="metric-value">{pendingLeaves.length}</div>
          <div className="metric-foot">
            {pendingLeaves.length === 0 ? 'All caught up' : 'Ready for HR review'}
          </div>
        </div>
      </div>

      <div className="split-grid">
        <div className="stack">
          <section className="card">
            <div className="card-header">
              <div>
                <h3>Recent payroll outlay</h3>
                <p className="cell-sub">Total gross earnings across completed runs</p>
              </div>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => onNavigate('payroll')}>
                View all <IconArrowRight size={14} />
              </button>
            </div>
            <div className="card-body">
              {chartRuns.length === 0 ? (
                <div className="empty-state" style={{ padding: '24px 0' }}>
                  <p style={{ marginBottom: 0 }}>Run your first payroll to see trend history here.</p>
                </div>
              ) : (
                <div className="bar-chart">
                  {chartRuns.map((run) => {
                    const heightPct = Math.max(10, Math.round((run.summary.totalGross / maxGross) * 100));
                    return (
                      <div key={run.id} className="bar-col">
                        <div className="bar-value">{formatCurrencyCompact(run.summary.totalGross, currency)}</div>
                        <div className="bar-track">
                          <div className="bar-fill" style={{ height: `${heightPct}%` }} />
                        </div>
                        <div className="bar-label">{run.payDate.slice(5)}</div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </section>

          <section className="card">
            <div className="card-header">
              <h3>Recent payroll runs</h3>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => onNavigate('payroll')}>
                Open payroll <IconArrowRight size={14} />
              </button>
            </div>
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Run</th>
                    <th>Pay Date</th>
                    <th>Frequency</th>
                    <th className="text-right">Net Pay</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {payrollRuns.slice(0, 4).map((run) => (
                    <tr key={run.id} className="clickable" onClick={() => onNavigate('payroll')}>
                      <td>
                        <div className="cell-title">{run.label}</div>
                        <div className="cell-sub mono">{run.code} · {run.summary.employeeCount} staff</div>
                      </td>
                      <td className="tabular">{formatDate(run.payDate)}</td>
                      <td>{FREQUENCIES[run.frequency]?.label || run.frequency}</td>
                      <td className="text-right tabular" style={{ fontWeight: 500 }}>
                        {formatCurrency(run.summary.totalNet, currency)}
                      </td>
                      <td>
                        <span className={`badge ${run.status === 'Paid' ? 'badge-success' : 'badge-warning'}`}>
                          {run.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                  {payrollRuns.length === 0 && (
                    <tr>
                      <td colSpan={5} className="text-subtle" style={{ textAlign: 'center', padding: 24 }}>
                        No payroll runs recorded yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>

        <div className="stack">
          <section className="card">
            <div className="card-header">
              <h3>Holiday &amp; leave queue</h3>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => onNavigate('leave')}>
                Manage
              </button>
            </div>
            <div className="simple-list">
              {pendingLeaves.length === 0 ? (
                <div style={{ padding: '24px 20px', color: 'var(--ink-tertiary)', fontSize: 13 }}>
                  No pending time-off or holiday pay requests.
                </div>
              ) : (
                pendingLeaves.slice(0, 4).map((req) => (
                  <div key={req.id} className="simple-list-row" style={{ flexDirection: 'column', alignItems: 'stretch', gap: 10 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                      <div>
                        <div className="cell-title">{req.employeeName}</div>
                        <div className="cell-sub">
                          {req.type} · {req.days} day(s) · {formatDate(req.startDate)}
                        </div>
                      </div>
                      <span className="badge badge-warning">Pending</span>
                    </div>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <button type="button" className="btn btn-primary btn-sm" onClick={() => onApproveLeave(req.id)}>
                        Approve
                      </button>
                      <button type="button" className="btn btn-secondary btn-sm" onClick={() => onRejectLeave(req.id)}>
                        Decline
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </section>

          <section className="card">
            <div className="card-header">
              <h3>Workforce mix</h3>
            </div>
            <div className="card-body">
              <div className="detail-list">
                <div>
                  <div className="detail-item-label">Full-time</div>
                  <div className="detail-item-value tabular">
                    {activeEmployees.filter((e) => e.employmentType === 'Full-time').length}
                  </div>
                </div>
                <div>
                  <div className="detail-item-label">Part-time</div>
                  <div className="detail-item-value tabular">
                    {activeEmployees.filter((e) => e.employmentType === 'Part-time').length}
                  </div>
                </div>
                <div>
                  <div className="detail-item-label">Contractors</div>
                  <div className="detail-item-value tabular">
                    {activeEmployees.filter((e) => e.employmentType === 'Contractor').length}
                  </div>
                </div>
                <div>
                  <div className="detail-item-label">Holiday rule</div>
                  <div className="detail-item-value tabular">
                    {tenant.settings.holidayMultiplier}x rate
                  </div>
                </div>
              </div>
              <div style={{ marginTop: 18 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 6 }}>
                  <span className="text-muted">Monthly plan seat usage ({plan.name})</span>
                  <span className="tabular" style={{ fontWeight: 600 }}>
                    {activeEmployees.length} / {plan.maxEmployees}
                  </span>
                </div>
                <div className="progress-track">
                  <div
                    className={`progress-fill ${seatPct >= 100 ? 'danger' : seatPct >= 80 ? 'warning' : ''}`}
                    style={{ width: `${seatPct}%` }}
                  />
                </div>
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
