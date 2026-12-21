import React, { useEffect, useMemo, useState } from 'react';
import { Modal } from '../components/Modal';
import { PayslipModal } from '../components/PayslipModal';
import { IconCheck, IconDownload, IconFileText, IconPlus } from '../components/Icons';
import {
  FREQUENCIES,
  addDays,
  computeBasePayForPeriod,
  computeLineItem,
  createDraftLineItem,
  downloadPayrollCsv,
  formatCurrency,
  formatDate,
  summarizeRun,
} from '../utils/payrollCalc';

export function PayrollView({
  tenant,
  employees,
  payrollRuns,
  autoOpenComposer,
  onClearAutoOpen,
  onSaveRun,
  onMarkPaid,
  onDeleteDraft,
}) {
  const currency = tenant.currency || 'USD';
  const [statusTab, setStatusTab] = useState('All');
  const [viewingRunId, setViewingRunId] = useState(null);
  const [payslipTarget, setPayslipTarget] = useState(null);

  const activeEmployees = useMemo(
    () => employees.filter((e) => e.status !== 'Inactive'),
    [employees]
  );

  const buildInitialRun = (defaultFreq) => {
    const freq = defaultFreq || tenant.settings.defaultFrequency;
    const days = freq === 'weekly' ? 6 : freq === 'biweekly' ? 13 : freq === 'semimonthly' ? 14 : freq === 'monthly' ? 29 : 0;
    const start = '2026-12-14';
    const end = days ? addDays(start, days) : start;
    const pay = days ? addDays(end, 4) : '2026-12-21';
    return {
      freq,
      start,
      end,
      pay,
      label:
        freq === 'offcycle'
          ? 'Off-cycle Bonus Run · Dec 21'
          : `${FREQUENCIES[freq]?.label} Payroll · Dec 2026`,
      items: activeEmployees.map((emp) => createDraftLineItem(emp, freq, tenant.settings)),
    };
  };

  // Composer state for on-demand / draft editing
  const [composerOpen, setComposerOpen] = useState(() => Boolean(autoOpenComposer));
  const [editingRunId, setEditingRunId] = useState(null);
  const [runLabel, setRunLabel] = useState(() => (autoOpenComposer ? buildInitialRun().label : ''));
  const [runFreq, setRunFreq] = useState(() => tenant.settings.defaultFrequency);
  const [periodStart, setPeriodStart] = useState(() => (autoOpenComposer ? buildInitialRun().start : '2026-12-14'));
  const [periodEnd, setPeriodEnd] = useState(() => (autoOpenComposer ? buildInitialRun().end : '2026-12-27'));
  const [payDate, setPayDate] = useState(() => (autoOpenComposer ? buildInitialRun().pay : '2026-12-31'));
  const [notes, setNotes] = useState('');
  const [draftItems, setDraftItems] = useState(() => (autoOpenComposer ? buildInitialRun().items : []));

  function openNewRun(defaultFreq) {
    const init = buildInitialRun(defaultFreq);
    setEditingRunId(null);
    setRunFreq(init.freq);
    setPeriodStart(init.start);
    setPeriodEnd(init.end);
    setPayDate(init.pay);
    setRunLabel(init.label);
    setNotes('');
    setDraftItems(init.items);
    setComposerOpen(true);
  }

  function openEditDraft(run) {
    setEditingRunId(run.id);
    setRunFreq(run.frequency);
    setPeriodStart(run.periodStart);
    setPeriodEnd(run.periodEnd);
    setPayDate(run.payDate);
    setRunLabel(run.label);
    setNotes(run.notes || '');
    setDraftItems((run.items || []).map((i) => ({ ...i, included: i.included !== false })));
    setComposerOpen(true);
  }

  useEffect(() => {
    if (autoOpenComposer) {
      onClearAutoOpen?.();
    }
  }, [autoOpenComposer, onClearAutoOpen]);

  function handleFrequencyChange(newFreq) {
    setRunFreq(newFreq);
    const days = newFreq === 'weekly' ? 6 : newFreq === 'biweekly' ? 13 : newFreq === 'semimonthly' ? 14 : newFreq === 'monthly' ? 29 : 0;
    if (days) {
      const end = addDays(periodStart, days);
      setPeriodEnd(end);
      setPayDate(addDays(end, 4));
    }
    setDraftItems((prev) =>
      prev.map((item) => {
        const emp = activeEmployees.find((e) => e.id === item.employeeId);
        if (!emp) return item;
        const basePay = computeBasePayForPeriod(emp, newFreq);
        return computeLineItem({ ...item, basePay });
      })
    );
  }

  function updateLine(employeeId, patch) {
    setDraftItems((prev) =>
      prev.map((item) =>
        item.employeeId === employeeId ? computeLineItem({ ...item, ...patch }) : item
      )
    );
  }

  function toggleAll(checked) {
    setDraftItems((prev) => prev.map((item) => ({ ...item, included: checked })));
  }

  const liveSummary = useMemo(() => summarizeRun(draftItems), [draftItems]);

  function commitRun(status) {
    const includedItems = draftItems.filter((i) => i.included !== false);
    if (includedItems.length === 0) return;
    onSaveRun({
      id: editingRunId,
      label: runLabel.trim() || `${FREQUENCIES[runFreq]?.label || 'Payroll'} Run`,
      frequency: runFreq,
      periodStart,
      periodEnd,
      payDate,
      notes,
      status,
      items: includedItems,
      summary: summarizeRun(includedItems),
    });
    setComposerOpen(false);
  }

  const filteredRuns = payrollRuns.filter((r) => statusTab === 'All' || r.status === statusTab);
  const viewingRun = payrollRuns.find((r) => r.id === viewingRunId) || null;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Payroll Runs</h1>
          <p className="page-subtitle">
            Generate payroll anytime — regular cycles ({FREQUENCIES[tenant.settings.defaultFrequency]?.label}) or off-cycle payouts.
          </p>
        </div>
        <div className="header-actions">
          <button type="button" className="btn btn-secondary" onClick={() => openNewRun('offcycle')}>
            Off-cycle payout
          </button>
          <button type="button" className="btn btn-primary" onClick={() => openNewRun(tenant.settings.defaultFrequency)}>
            <IconPlus size={15} />
            Run payroll
          </button>
        </div>
      </div>

      <section className="card">
        <div className="table-toolbar">
          <div className="tabs" role="tablist">
            {['All', 'Draft', 'Paid'].map((tab) => (
              <button
                key={tab}
                type="button"
                role="tab"
                aria-selected={statusTab === tab}
                className={`tab-btn ${statusTab === tab ? 'active' : ''}`}
                onClick={() => setStatusTab(tab)}
              >
                {tab}
              </button>
            ))}
          </div>
          <div className="text-subtle" style={{ fontSize: 12.5 }}>
            {filteredRuns.length} run{filteredRuns.length === 1 ? '' : 's'}
          </div>
        </div>

        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Payroll Run</th>
                <th>Period</th>
                <th>Pay Date</th>
                <th>Frequency</th>
                <th className="text-right">Gross Pay</th>
                <th className="text-right">Net Pay</th>
                <th>Status</th>
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredRuns.map((run) => (
                <tr key={run.id} className="clickable" onClick={() => setViewingRunId(run.id)}>
                  <td>
                    <div className="cell-title">{run.label}</div>
                    <div className="cell-sub mono">{run.code} · {run.summary.employeeCount} employee(s)</div>
                  </td>
                  <td className="tabular text-muted">
                    {formatDate(run.periodStart)} – {formatDate(run.periodEnd)}
                  </td>
                  <td className="tabular">{formatDate(run.payDate)}</td>
                  <td>
                    <span className={`badge ${run.frequency === 'offcycle' ? 'badge-info' : 'badge-neutral'}`}>
                      {FREQUENCIES[run.frequency]?.label || run.frequency}
                    </span>
                  </td>
                  <td className="text-right tabular">{formatCurrency(run.summary.totalGross, currency)}</td>
                  <td className="text-right tabular" style={{ fontWeight: 600 }}>
                    {formatCurrency(run.summary.totalNet, currency)}
                  </td>
                  <td>
                    <span className={`badge ${run.status === 'Paid' ? 'badge-success' : 'badge-warning'}`}>
                      {run.status}
                    </span>
                  </td>
                  <td className="text-right" onClick={(e) => e.stopPropagation()}>
                    <div className="cell-actions">
                      {run.status === 'Draft' ? (
                        <button type="button" className="btn btn-primary btn-sm" onClick={() => openEditDraft(run)}>
                          Edit &amp; process
                        </button>
                      ) : (
                        <>
                          <button type="button" className="btn btn-secondary btn-sm" onClick={() => setViewingRunId(run.id)}>
                            Payslips
                          </button>
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm btn-icon"
                            title="Export CSV"
                            aria-label="Export CSV"
                            onClick={() => downloadPayrollCsv(run, tenant.name)}
                          >
                            <IconDownload size={15} />
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {filteredRuns.length === 0 && (
                <tr>
                  <td colSpan={8}>
                    <div className="empty-state">
                      <h3>No payroll runs here</h3>
                      <p>Generate a payroll run whenever you&apos;re ready to pay your team.</p>
                      <button type="button" className="btn btn-primary" onClick={() => openNewRun(tenant.settings.defaultFrequency)}>
                        <IconPlus size={15} /> Run payroll now
                      </button>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Run Detail Modal */}
      {viewingRun && !payslipTarget && (
        <Modal
          title={viewingRun.label}
          subtitle={`${viewingRun.code} · ${formatDate(viewingRun.periodStart)} to ${formatDate(viewingRun.periodEnd)} · Pay date ${formatDate(viewingRun.payDate)}`}
          size="xl"
          onClose={() => setViewingRunId(null)}
          footer={
            <>
              {viewingRun.status === 'Draft' && (
                <button
                  type="button"
                  className="btn btn-danger"
                  style={{ marginRight: 'auto' }}
                  onClick={() => {
                    onDeleteDraft(viewingRun.id);
                    setViewingRunId(null);
                  }}
                >
                  Delete draft
                </button>
              )}
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => downloadPayrollCsv(viewingRun, tenant.name)}
              >
                <IconDownload size={15} /> Export CSV
              </button>
              {viewingRun.status === 'Draft' ? (
                <>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => {
                      const target = viewingRun;
                      setViewingRunId(null);
                      openEditDraft(target);
                    }}
                  >
                    Edit amounts
                  </button>
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => {
                      onMarkPaid(viewingRun.id);
                      setViewingRunId(null);
                    }}
                  >
                    <IconCheck size={15} /> Approve &amp; mark paid
                  </button>
                </>
              ) : (
                <button type="button" className="btn btn-primary" onClick={() => setViewingRunId(null)}>
                  Done
                </button>
              )}
            </>
          }
        >
          <div className="metrics-grid" style={{ marginBottom: 18 }}>
            <div className="metric-card">
              <div className="metric-label">Gross payroll</div>
              <div className="metric-value" style={{ fontSize: 21 }}>{formatCurrency(viewingRun.summary.totalGross, currency)}</div>
            </div>
            <div className="metric-card">
              <div className="metric-label">Holiday pay</div>
              <div className="metric-value" style={{ fontSize: 21 }}>{formatCurrency(viewingRun.summary.totalHoliday, currency)}</div>
            </div>
            <div className="metric-card">
              <div className="metric-label">Tax withholding</div>
              <div className="metric-value" style={{ fontSize: 21 }}>{formatCurrency(viewingRun.summary.totalTax, currency)}</div>
            </div>
            <div className="metric-card">
              <div className="metric-label">Total net pay</div>
              <div className="metric-value" style={{ fontSize: 21, color: 'var(--accent)' }}>{formatCurrency(viewingRun.summary.totalNet, currency)}</div>
            </div>
          </div>

          {viewingRun.notes && (
            <p className="text-muted" style={{ fontSize: 13, marginBottom: 14 }}>
              <strong>Notes:</strong> {viewingRun.notes}
            </p>
          )}

          <div className="card">
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Employee</th>
                    <th className="text-right">Base Pay</th>
                    <th className="text-right">Holiday</th>
                    <th className="text-right">Overtime</th>
                    <th className="text-right">Bonus</th>
                    <th className="text-right">Tax / Ded.</th>
                    <th className="text-right">Net Pay</th>
                    <th className="text-right">Payslip</th>
                  </tr>
                </thead>
                <tbody>
                  {(viewingRun.items || []).map((item) => (
                    <tr key={item.employeeId}>
                      <td>
                        <div className="cell-title">{item.employeeName}</div>
                        <div className="cell-sub">{item.designation}</div>
                      </td>
                      <td className="text-right tabular">{formatCurrency(item.basePay, currency)}</td>
                      <td className="text-right tabular">
                        {item.holidayPay > 0 ? `${formatCurrency(item.holidayPay, currency)}` : '—'}
                      </td>
                      <td className="text-right tabular">
                        {item.overtimePay > 0 ? `${formatCurrency(item.overtimePay, currency)}` : '—'}
                      </td>
                      <td className="text-right tabular">
                        {item.bonus > 0 ? `${formatCurrency(item.bonus, currency)}` : '—'}
                      </td>
                      <td className="text-right tabular text-muted">
                        -{formatCurrency(item.totalDeductions, currency)}
                      </td>
                      <td className="text-right tabular" style={{ fontWeight: 600 }}>
                        {formatCurrency(item.netPay, currency)}
                      </td>
                      <td className="text-right">
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => setPayslipTarget({ run: viewingRun, item })}
                        >
                          <IconFileText size={14} /> View
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </Modal>
      )}

      {/* On-Demand Payroll Composer */}
      {composerOpen && (
        <Modal
          title={editingRunId ? 'Edit draft payroll run' : 'Generate on-demand payroll'}
          subtitle="Adjust base pay, holiday days, overtime hours, or bonuses before finalizing."
          size="xl"
          onClose={() => setComposerOpen(false)}
          footer={
            <>
              <button type="button" className="btn btn-ghost" style={{ marginRight: 'auto' }} onClick={() => setComposerOpen(false)}>
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                disabled={liveSummary.employeeCount === 0}
                onClick={() => commitRun('Draft')}
              >
                Save as draft
              </button>
              <button
                type="button"
                className="btn btn-primary"
                disabled={liveSummary.employeeCount === 0}
                onClick={() => commitRun('Paid')}
              >
                <IconCheck size={15} /> Approve &amp; process payroll
              </button>
            </>
          }
        >
          <div className="form-grid" style={{ gridTemplateColumns: '2fr 1fr 1fr 1fr 1fr', marginBottom: 18 }}>
            <div className="field">
              <label htmlFor="run-label">Run label</label>
              <input id="run-label" className="input" value={runLabel} onChange={(e) => setRunLabel(e.target.value)} />
            </div>
            <div className="field">
              <label htmlFor="run-freq">Frequency</label>
              <select id="run-freq" className="select" value={runFreq} onChange={(e) => handleFrequencyChange(e.target.value)}>
                <option value="weekly">Weekly</option>
                <option value="biweekly">Bi-weekly</option>
                <option value="semimonthly">Semi-monthly</option>
                <option value="monthly">Monthly</option>
                <option value="offcycle">Off-cycle</option>
              </select>
            </div>
            <div className="field">
              <label htmlFor="run-start">Period start</label>
              <input id="run-start" className="input" type="date" value={periodStart} onChange={(e) => setPeriodStart(e.target.value)} />
            </div>
            <div className="field">
              <label htmlFor="run-end">Period end</label>
              <input id="run-end" className="input" type="date" value={periodEnd} onChange={(e) => setPeriodEnd(e.target.value)} />
            </div>
            <div className="field">
              <label htmlFor="run-paydate">Pay date</label>
              <input id="run-paydate" className="input" type="date" value={payDate} onChange={(e) => setPayDate(e.target.value)} />
            </div>
          </div>

          <div className="card">
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th style={{ width: 38 }}>
                      <input
                        type="checkbox"
                        checked={draftItems.length > 0 && draftItems.every((i) => i.included !== false)}
                        onChange={(e) => toggleAll(e.target.checked)}
                        aria-label="Include all employees"
                      />
                    </th>
                    <th>Employee</th>
                    <th className="text-right">Base ({currency})</th>
                    <th className="text-right">Holiday days</th>
                    <th className="text-right">OT hrs</th>
                    <th className="text-right">Bonus ({currency})</th>
                    <th className="text-right">Tax %</th>
                    <th className="text-right">Net Pay</th>
                  </tr>
                </thead>
                <tbody>
                  {draftItems.map((item) => {
                    const included = item.included !== false;
                    return (
                      <tr key={item.employeeId} style={{ opacity: included ? 1 : 0.45 }}>
                        <td>
                          <input
                            type="checkbox"
                            checked={included}
                            onChange={(e) => updateLine(item.employeeId, { included: e.target.checked })}
                            aria-label={`Include ${item.employeeName}`}
                          />
                        </td>
                        <td>
                          <div className="cell-title">{item.employeeName}</div>
                          <div className="cell-sub">
                            {item.designation} · Hol {item.holidayMultiplier}x
                          </div>
                        </td>
                        <td className="text-right">
                          <input
                            className="table-input"
                            type="number"
                            min="0"
                            step="10"
                            value={item.basePay}
                            onChange={(e) => updateLine(item.employeeId, { basePay: e.target.value })}
                          />
                        </td>
                        <td className="text-right">
                          <input
                            className="table-input"
                            style={{ width: 64 }}
                            type="number"
                            min="0"
                            max="30"
                            step="0.5"
                            value={item.holidayDays}
                            onChange={(e) => updateLine(item.employeeId, { holidayDays: e.target.value })}
                          />
                        </td>
                        <td className="text-right">
                          <input
                            className="table-input"
                            style={{ width: 64 }}
                            type="number"
                            min="0"
                            max="100"
                            step="0.5"
                            value={item.overtimeHours}
                            onChange={(e) => updateLine(item.employeeId, { overtimeHours: e.target.value })}
                          />
                        </td>
                        <td className="text-right">
                          <input
                            className="table-input"
                            style={{ width: 78 }}
                            type="number"
                            min="0"
                            step="25"
                            value={item.bonus}
                            onChange={(e) => updateLine(item.employeeId, { bonus: e.target.value })}
                          />
                        </td>
                        <td className="text-right">
                          <input
                            className="table-input"
                            style={{ width: 60 }}
                            type="number"
                            min="0"
                            max="60"
                            step="1"
                            value={item.taxRate}
                            onChange={(e) => updateLine(item.employeeId, { taxRate: e.target.value })}
                          />
                        </td>
                        <td className="text-right tabular" style={{ fontWeight: 600 }}>
                          {formatCurrency(item.netPay, currency)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <div className="field" style={{ marginTop: 14 }}>
            <label htmlFor="run-notes">Notes (optional)</label>
            <input
              id="run-notes"
              className="input"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Includes winter holiday pay and December bonuses"
            />
          </div>

          <div className="run-summary-bar">
            <div className="run-summary-stats">
              <div className="run-summary-item">
                <span>Included</span>
                <strong>{liveSummary.employeeCount} staff</strong>
              </div>
              <div className="run-summary-item">
                <span>Holiday Pay</span>
                <strong>{formatCurrency(liveSummary.totalHoliday, currency)}</strong>
              </div>
              <div className="run-summary-item">
                <span>Gross Total</span>
                <strong>{formatCurrency(liveSummary.totalGross, currency)}</strong>
              </div>
              <div className="run-summary-item">
                <span>Taxes</span>
                <strong>{formatCurrency(liveSummary.totalTax, currency)}</strong>
              </div>
            </div>
            <div className="run-summary-item" style={{ textAlign: 'right' }}>
              <span>Net Payout</span>
              <strong style={{ color: 'var(--accent)', fontSize: 22 }}>
                {formatCurrency(liveSummary.totalNet, currency)}
              </strong>
            </div>
          </div>
        </Modal>
      )}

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
