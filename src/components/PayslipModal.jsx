import React from 'react';
import { Modal } from './Modal';
import { IconPrinter } from './Icons';
import { FREQUENCIES, formatCurrency, formatDate, maskAccount } from '../utils/payrollCalc';

export function PayslipModal({ tenant, run, item, onClose }) {
  if (!tenant || !run || !item) return null;
  const currency = tenant.currency || 'USD';

  return (
    <Modal
      title="Payslip Preview"
      subtitle={`${run.code} · Pay date ${formatDate(run.payDate)}`}
      size="lg"
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn btn-secondary" onClick={onClose}>
            Close
          </button>
          <button type="button" className="btn btn-primary" onClick={() => window.print()}>
            <IconPrinter size={15} />
            Print / Save PDF
          </button>
        </>
      }
    >
      <div className="payslip-doc printable-payslip">
        <div className="payslip-header">
          <div>
            <div className="payslip-company">{tenant.name}</div>
            <div className="cell-sub" style={{ marginTop: 3 }}>
              {tenant.location} · {tenant.taxId}
            </div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div className="badge badge-success">{run.status}</div>
            <div className="mono text-subtle" style={{ marginTop: 6 }}>{run.code}</div>
          </div>
        </div>

        <div className="payslip-meta-grid">
          <div>
            <div className="detail-item-label">Employee</div>
            <div className="detail-item-value">{item.employeeName}</div>
            <div className="cell-sub">{item.designation}</div>
          </div>
          <div>
            <div className="detail-item-label">Employee ID &amp; Dept</div>
            <div className="detail-item-value mono">{item.employeeCode}</div>
            <div className="cell-sub">{item.department}</div>
          </div>
          <div>
            <div className="detail-item-label">Payment Frequency</div>
            <div className="detail-item-value">{FREQUENCIES[run.frequency]?.label || run.frequency}</div>
            <div className="cell-sub">Paid to {maskAccount(item.bankLast4)}</div>
          </div>
          <div>
            <div className="detail-item-label">Pay Period Start</div>
            <div className="detail-item-value">{formatDate(run.periodStart)}</div>
          </div>
          <div>
            <div className="detail-item-label">Pay Period End</div>
            <div className="detail-item-value">{formatDate(run.periodEnd)}</div>
          </div>
          <div>
            <div className="detail-item-label">Pay Date</div>
            <div className="detail-item-value">{formatDate(run.payDate)}</div>
          </div>
        </div>

        <table className="payslip-lines">
          <thead>
            <tr>
              <th>Description</th>
              <th className="text-right">Units / Rate</th>
              <th className="text-right">Earnings</th>
              <th className="text-right">Deductions</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Base {item.payType === 'hourly' ? 'Hourly Wages' : 'Salary'}</td>
              <td className="text-right text-muted tabular">
                {item.payType === 'hourly' ? `${item.regularHours} hrs @ ${formatCurrency(item.hourlyRate, currency)}/hr` : 'Period salary'}
              </td>
              <td className="text-right tabular">{formatCurrency(item.basePay, currency)}</td>
              <td className="text-right text-subtle">—</td>
            </tr>
            {item.holidayPay > 0 && (
              <tr>
                <td>Holiday Pay</td>
                <td className="text-right text-muted tabular">
                  {item.holidayDays} day(s) × {item.holidayMultiplier}x
                </td>
                <td className="text-right tabular">{formatCurrency(item.holidayPay, currency)}</td>
                <td className="text-right text-subtle">—</td>
              </tr>
            )}
            {item.overtimePay > 0 && (
              <tr>
                <td>Overtime Pay</td>
                <td className="text-right text-muted tabular">
                  {item.overtimeHours} hrs × {item.overtimeMultiplier}x
                </td>
                <td className="text-right tabular">{formatCurrency(item.overtimePay, currency)}</td>
                <td className="text-right text-subtle">—</td>
              </tr>
            )}
            {item.bonus > 0 && (
              <tr>
                <td>Bonus / Reimbursement</td>
                <td className="text-right text-muted">One-time adjustment</td>
                <td className="text-right tabular">{formatCurrency(item.bonus, currency)}</td>
                <td className="text-right text-subtle">—</td>
              </tr>
            )}
            <tr>
              <td>Tax Withholding</td>
              <td className="text-right text-muted tabular">{item.taxRate}% of gross</td>
              <td className="text-right text-subtle">—</td>
              <td className="text-right tabular">{formatCurrency(item.taxAmount, currency)}</td>
            </tr>
            {item.otherDeductions > 0 && (
              <tr>
                <td>Other Deductions</td>
                <td className="text-right text-muted">Benefits / adjustments</td>
                <td className="text-right text-subtle">—</td>
                <td className="text-right tabular">{formatCurrency(item.otherDeductions, currency)}</td>
              </tr>
            )}
            <tr style={{ fontWeight: 600 }}>
              <td colSpan={2}>Totals</td>
              <td className="text-right tabular">{formatCurrency(item.grossPay, currency)}</td>
              <td className="text-right tabular">{formatCurrency(item.totalDeductions, currency)}</td>
            </tr>
          </tbody>
        </table>

        <div className="payslip-net-box">
          <div>
            <div style={{ fontSize: 12, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--accent)' }}>
              Net Pay
            </div>
            <div className="cell-sub">Direct deposit · {maskAccount(item.bankLast4)}</div>
          </div>
          <strong>{formatCurrency(item.netPay, currency)}</strong>
        </div>

        <p className="cell-sub" style={{ marginTop: 18 }}>
          Generated by Paylite Payroll HRMS · Please contact your HR manager for any questions regarding this statement.
        </p>
      </div>
    </Modal>
  );
}
