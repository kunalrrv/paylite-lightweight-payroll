import React, { useState } from 'react';
import { PayslipModal } from '../components/PayslipModal';
import { IconFileText } from '../components/Icons';
import { CURRENT_LEAVE_YEAR, getEmployeeYearBalance } from '../utils/leaveUtils';
import {
  FREQUENCIES,
  computeNextPayDate,
  formatCurrency,
  formatDate,
  getInitials,
  maskAccount,
} from '../utils/payrollCalc';

export function EmployeePortalView({ section, tenant, employee, payrollRuns, leaveRequests, onNavigate }) {
  const [payslipTarget, setPayslipTarget] = useState(null);
  const currency = tenant.currency || 'USD';

  if (!employee) {
    return (
      <div className="empty-state card">
        <h3>Profile not linked</h3>
        <p>Please ask your HR manager to link your user login to an employee record.</p>
      </div>
    );
  }

  const myPayslips = payrollRuns
    .filter((r) => r.status === 'Paid')
    .map((run) => {
      const item = (run.items || []).find((i) => i.employeeId === employee.id);
      return item ? { run, item } : null;
    })
    .filter(Boolean);

  const latestSlip = myPayslips[0] || null;
  const effFreq = employee.payFrequencyOverride || tenant.settings.defaultFrequency;
  const nextPayDate = computeNextPayDate(latestSlip?.run.payDate, effFreq);
  const yearBalance = getEmployeeYearBalance(employee, leaveRequests, CURRENT_LEAVE_YEAR);
  const holidayLeft = yearBalance.availableToApply;
  const pendingCount = leaveRequests.filter((l) => l.employeeId === employee.id && l.status === 'Pending').length;
  const ytdNet = myPayslips.reduce((sum, p) => sum + p.item.netPay, 0);

  if (section === 'my-payslips') {
    return (
      <div>
        <div className="page-header">
          <div>
            <h1>My Payslips</h1>
            <p className="page-subtitle">
              Your personal wage statements at {tenant.name}.
            </p>
          </div>
        </div>

        <section className="card">
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Pay Period</th>
                  <th>Pay Date</th>
                  <th className="text-right">Gross</th>
                  <th className="text-right">Holiday Pay</th>
                  <th className="text-right">Taxes</th>
                  <th className="text-right">Net Pay</th>
                  <th className="text-right">Statement</th>
                </tr>
              </thead>
              <tbody>
                {myPayslips.map(({ run, item }) => (
                  <tr key={run.id}>
                    <td>
                      <div className="cell-title">{run.label}</div>
                      <div className="cell-sub mono">{run.code}</div>
                    </td>
                    <td className="tabular">{formatDate(run.payDate)}</td>
                    <td className="text-right tabular">{formatCurrency(item.grossPay, currency)}</td>
                    <td className="text-right tabular">
                      {item.holidayPay > 0 ? formatCurrency(item.holidayPay, currency) : '—'}
                    </td>
                    <td className="text-right tabular text-muted">-{formatCurrency(item.totalDeductions, currency)}</td>
                    <td className="text-right tabular" style={{ fontWeight: 600 }}>
                      {formatCurrency(item.netPay, currency)}
                    </td>
                    <td className="text-right">
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => setPayslipTarget({ run, item })}
                      >
                        <IconFileText size={14} /> View PDF
                      </button>
                    </td>
                  </tr>
                ))}
                {myPayslips.length === 0 && (
                  <tr>
                    <td colSpan={7} style={{ textAlign: 'center', padding: 28, color: 'var(--ink-tertiary)' }}>
                      No completed payslips are available yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        {payslipTarget && (
          <PayslipModal
            tenant={tenant}
            run={payslipTarget.run}
            item={payslipTarget.item}
            onClose={() => setPayslipTarget(null)}
          />
        )}
      </div>
    );
  }

  if (section === 'my-profile') {
    return (
      <div>
        <div className="page-header">
          <div>
            <h1>My Profile</h1>
            <p className="page-subtitle">Employment details and direct deposit information on file.</p>
          </div>
        </div>

        <section className="card">
          <div className="card-body">
            <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 24 }}>
              <div className="avatar lg">{getInitials(employee.fullName)}</div>
              <div>
                <h2 style={{ fontSize: 20 }}>{employee.fullName}</h2>
                <div className="text-muted">{employee.designation} · {employee.department}</div>
                <div className="mono text-subtle" style={{ marginTop: 3 }}>{employee.code}</div>
              </div>
            </div>

            <div className="detail-list">
              <div>
                <div className="detail-item-label">Work Email</div>
                <div className="detail-item-value">{employee.email}</div>
              </div>
              <div>
                <div className="detail-item-label">Phone</div>
                <div className="detail-item-value">{employee.phone || '—'}</div>
              </div>
              <div>
                <div className="detail-item-label">Employment Type</div>
                <div className="detail-item-value">{employee.employmentType}</div>
              </div>
              <div>
                <div className="detail-item-label">Joining Date</div>
                <div className="detail-item-value">{formatDate(employee.joiningDate)}</div>
              </div>
              <div>
                <div className="detail-item-label">Compensation</div>
                <div className="detail-item-value tabular">
                  {employee.payType === 'hourly'
                    ? `${formatCurrency(employee.basePay, currency)} / hour`
                    : `${formatCurrency(employee.basePay, currency)} / year`}
                </div>
              </div>
              <div>
                <div className="detail-item-label">Payment Frequency</div>
                <div className="detail-item-value">{FREQUENCIES[effFreq]?.label}</div>
              </div>
              <div>
                <div className="detail-item-label">Bank Account</div>
                <div className="detail-item-value">
                  {employee.bankName || '—'} · <span className="mono">{maskAccount(employee.bankLast4)}</span>
                </div>
              </div>
              <div>
                <div className="detail-item-label">Emergency Contact</div>
                <div className="detail-item-value">{employee.emergencyContact || '—'}</div>
              </div>
            </div>
            <p className="cell-sub" style={{ marginTop: 22 }}>
              To update your bank account, tax withholding, or designation, please contact your HR manager.
            </p>
          </div>
        </section>
      </div>
    );
  }

  // Default: My Overview
  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Welcome back, {employee.fullName.split(' ')[0]}</h1>
          <p className="page-subtitle">
            {employee.designation} · {tenant.name}
          </p>
        </div>
        <div className="header-actions">
          <button type="button" className="btn btn-secondary" onClick={() => onNavigate('my-leave')}>
            Request time off
          </button>
          <button type="button" className="btn btn-primary" onClick={() => onNavigate('my-payslips')}>
            View payslips
          </button>
        </div>
      </div>

      <div className="metrics-grid">
        <div className="metric-card">
          <div className="metric-label">Latest net pay</div>
          <div className="metric-value">
            {latestSlip ? formatCurrency(latestSlip.item.netPay, currency) : '—'}
          </div>
          <div className="metric-foot">
            {latestSlip ? `Paid ${formatDate(latestSlip.run.payDate)}` : 'No payouts yet'}
          </div>
        </div>
        <div className="metric-card">
          <div className="metric-label">Next expected payday</div>
          <div className="metric-value" style={{ fontSize: 22 }}>{formatDate(nextPayDate)}</div>
          <div className="metric-foot">{FREQUENCIES[effFreq]?.label} schedule</div>
        </div>
        <div className="metric-card">
          <div className="metric-label">Available holiday balance</div>
          <div
            className="metric-value"
            style={{ color: holidayLeft <= 0 ? 'var(--danger-ink)' : 'var(--ink)' }}
          >
            {holidayLeft} days
          </div>
          <div className="metric-foot">
            {yearBalance.totalAllowed} allowed
            {yearBalance.carryForward > 0 ? ` (+${yearBalance.carryForward} CF)` : ''} · {employee.holidayPayMultiplier}x rate
          </div>
        </div>
        <div className="metric-card">
          <div className="metric-label">Total paid (recorded)</div>
          <div className="metric-value" style={{ fontSize: 22 }}>{formatCurrency(ytdNet, currency)}</div>
          <div className="metric-foot">{pendingCount} pending leave request(s)</div>
        </div>
      </div>

      <section className="card">
        <div className="card-header">
          <h3>Recent payslips</h3>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => onNavigate('my-payslips')}>
            All statements
          </button>
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Statement</th>
                <th>Pay Date</th>
                <th className="text-right">Gross</th>
                <th className="text-right">Net Pay</th>
                <th className="text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {myPayslips.slice(0, 3).map(({ run, item }) => (
                <tr key={run.id}>
                  <td>
                    <div className="cell-title">{run.label}</div>
                    <div className="cell-sub mono">{run.code}</div>
                  </td>
                  <td className="tabular">{formatDate(run.payDate)}</td>
                  <td className="text-right tabular">{formatCurrency(item.grossPay, currency)}</td>
                  <td className="text-right tabular" style={{ fontWeight: 600 }}>{formatCurrency(item.netPay, currency)}</td>
                  <td className="text-right">
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => setPayslipTarget({ run, item })}
                    >
                      View PDF
                    </button>
                  </td>
                </tr>
              ))}
              {myPayslips.length === 0 && (
                <tr>
                  <td colSpan={5} style={{ textAlign: 'center', padding: 24, color: 'var(--ink-tertiary)' }}>
                    No payslips available yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {payslipTarget && (
        <PayslipModal
          tenant={tenant}
          run={payslipTarget.run}
          item={payslipTarget.item}
          onClose={() => setPayslipTarget(null)}
        />
      )}
    </div>
  );
}
