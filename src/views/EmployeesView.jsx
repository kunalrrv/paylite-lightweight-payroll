import React, { useMemo, useState } from 'react';
import { Drawer, Modal } from '../components/Modal';
import { IconEdit, IconPlus, IconSearch } from '../components/Icons';
import { can, getPlanById } from '../services/store';
import {
  FREQUENCIES,
  formatCurrency,
  formatDate,
  getDailyRate,
  getInitials,
  maskAccount,
} from '../utils/payrollCalc';

const EMPTY_FORM = {
  fullName: '',
  email: '',
  phone: '',
  designation: '',
  department: 'Operations',
  employmentType: 'Full-time',
  status: 'Active',
  joiningDate: '2026-12-21',
  payType: 'salary',
  basePay: '',
  payFrequencyOverride: '',
  taxRate: 18,
  taxId: '',
  holidayAllowance: 18,
  holidayUsed: 0,
  holidayPayMultiplier: 1.5,
  overtimeMultiplier: 1.5,
  bankName: '',
  bankLast4: '',
  routingCode: '',
  emergencyContact: '',
};

export function EmployeesView({
  userRole,
  tenant,
  employees,
  onSaveEmployee,
  onDeleteEmployee,
  onNavigate,
}) {
  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [selectedEmp, setSelectedEmp] = useState(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState('');

  const currency = tenant.currency || 'USD';
  const plan = getPlanById(tenant.planId);
  const activeCount = employees.filter((e) => e.status !== 'Inactive').length;
  const atSeatLimit = activeCount >= plan.maxEmployees;

  const departments = useMemo(() => {
    const set = new Set(employees.map((e) => e.department).filter(Boolean));
    return ['All', ...Array.from(set).sort()];
  }, [employees]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return employees.filter((emp) => {
      const matchesDept = deptFilter === 'All' || emp.department === deptFilter;
      const matchesStatus = statusFilter === 'All' || emp.status === statusFilter;
      const matchesQuery =
        !q ||
        emp.fullName.toLowerCase().includes(q) ||
        emp.designation.toLowerCase().includes(q) ||
        emp.email.toLowerCase().includes(q) ||
        emp.code.toLowerCase().includes(q);
      return matchesDept && matchesStatus && matchesQuery;
    });
  }, [employees, search, deptFilter, statusFilter]);

  function openAdd() {
    setEditingId(null);
    setForm({
      ...EMPTY_FORM,
      taxRate: tenant.settings.defaultTaxRate,
      holidayAllowance: tenant.settings.defaultHolidayDays ?? 18,
      holidayPayMultiplier: tenant.settings.holidayMultiplier ?? 1.5,
      overtimeMultiplier: tenant.settings.overtimeMultiplier ?? 1.5,
    });
    setFormError('');
    setModalOpen(true);
  }

  function openEdit(emp) {
    setEditingId(emp.id);
    setForm({
      fullName: emp.fullName,
      email: emp.email,
      phone: emp.phone || '',
      designation: emp.designation,
      department: emp.department || 'Operations',
      employmentType: emp.employmentType || 'Full-time',
      status: emp.status || 'Active',
      joiningDate: emp.joiningDate || '2026-12-21',
      payType: emp.payType || 'salary',
      basePay: String(emp.basePay ?? ''),
      payFrequencyOverride: emp.payFrequencyOverride || '',
      taxRate: emp.taxRate ?? 18,
      taxId: emp.taxId || '',
      holidayAllowance: emp.holidayAllowance ?? 15,
      holidayUsed: emp.holidayUsed ?? 0,
      holidayPayMultiplier: emp.holidayPayMultiplier ?? 1.5,
      overtimeMultiplier: emp.overtimeMultiplier ?? 1.5,
      bankName: emp.bankName || '',
      bankLast4: emp.bankLast4 || '',
      routingCode: emp.routingCode || '',
      emergencyContact: emp.emergencyContact || '',
    });
    setFormError('');
    setSelectedEmp(null);
    setModalOpen(true);
  }

  function handleSubmit(e) {
    e.preventDefault();
    if (!form.fullName.trim() || !form.email.trim() || !form.designation.trim()) {
      setFormError('Full name, email, and designation are required.');
      return;
    }
    const baseNum = Number(form.basePay);
    if (!Number.isFinite(baseNum) || baseNum <= 0) {
      setFormError('Please enter a valid positive compensation amount.');
      return;
    }
    if (!editingId && form.status !== 'Inactive' && atSeatLimit) {
      setFormError(`Your ${plan.name} plan allows up to ${plan.maxEmployees} active employees. Upgrade your monthly plan or set status to Inactive.`);
      return;
    }
    onSaveEmployee(editingId, {
      ...form,
      fullName: form.fullName.trim(),
      email: form.email.trim(),
      designation: form.designation.trim(),
      basePay: baseNum,
      taxRate: Number(form.taxRate) || 0,
      holidayAllowance: Number(form.holidayAllowance) || 0,
      holidayUsed: Number(form.holidayUsed) || 0,
      holidayPayMultiplier: Number(form.holidayPayMultiplier) || 1,
      overtimeMultiplier: Number(form.overtimeMultiplier) || 1.5,
      bankLast4: (form.bankLast4 || '0000').replace(/\D/g, '').slice(-4) || '0000',
    });
    setModalOpen(false);
  }

  const updateField = (key) => (e) => setForm((prev) => ({ ...prev, [key]: e.target.value }));

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Employees</h1>
          <p className="page-subtitle">
            {activeCount} active of {plan.maxEmployees} seats on your {plan.name} monthly plan
          </p>
        </div>
        <div className="header-actions">
          <button
            type="button"
            className="btn btn-primary"
            onClick={openAdd}
          >
            <IconPlus size={15} />
            Add employee
          </button>
        </div>
      </div>

      {atSeatLimit && (
        <div className="notice warning" style={{ marginBottom: 16 }}>
          <span>
            You&apos;ve reached the <strong>{plan.maxEmployees}-employee</strong> limit on the {plan.name} plan (${plan.priceMonthly}/mo).
          </span>
          {can(userRole, 'billing.manage') && (
            <button type="button" className="btn btn-secondary btn-sm" onClick={() => onNavigate('billing')}>
              Upgrade plan
            </button>
          )}
        </div>
      )}

      <section className="card">
        <div className="table-toolbar">
          <div className="toolbar-filters">
            <div className="search-box">
              <IconSearch size={15} />
              <input
                className="input"
                type="search"
                placeholder="Search name, role, ID..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <select className="select" style={{ width: 'auto' }} value={deptFilter} onChange={(e) => setDeptFilter(e.target.value)}>
              {departments.map((d) => (
                <option key={d} value={d}>{d === 'All' ? 'All departments' : d}</option>
              ))}
            </select>
            <select className="select" style={{ width: 'auto' }} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="All">All statuses</option>
              <option value="Active">Active</option>
              <option value="On Leave">On Leave</option>
              <option value="Inactive">Inactive</option>
            </select>
          </div>
          <div className="text-subtle" style={{ fontSize: 12.5 }}>
            {filtered.length} employee{filtered.length === 1 ? '' : 's'}
          </div>
        </div>

        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Employee</th>
                <th>Designation &amp; Dept</th>
                <th>Compensation</th>
                <th>Pay Frequency</th>
                <th>Holiday Balance</th>
                <th>Status</th>
                <th className="text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((emp) => {
                const effFreq = emp.payFrequencyOverride || tenant.settings.defaultFrequency;
                const remaining = Math.max(0, (emp.holidayAllowance || 0) - (emp.holidayUsed || 0));
                return (
                  <tr key={emp.id} className="clickable" onClick={() => setSelectedEmp(emp)}>
                    <td>
                      <div className="cell-primary">
                        <div className="avatar sm">{getInitials(emp.fullName)}</div>
                        <div>
                          <div className="cell-title">{emp.fullName}</div>
                          <div className="cell-sub mono">{emp.code} · {emp.email}</div>
                        </div>
                      </div>
                    </td>
                    <td>
                      <div className="cell-title">{emp.designation}</div>
                      <div className="cell-sub">{emp.department} · {emp.employmentType}</div>
                    </td>
                    <td className="tabular" style={{ whiteSpace: 'nowrap' }}>
                      <div style={{ fontWeight: 500 }}>
                        {emp.payType === 'hourly'
                          ? `${formatCurrency(emp.basePay, currency)} / hr`
                          : `${formatCurrency(emp.basePay, currency)} / yr`}
                      </div>
                      <div className="cell-sub">Tax {emp.taxRate}%</div>
                    </td>
                    <td style={{ whiteSpace: 'nowrap' }}>
                      <span>{FREQUENCIES[effFreq]?.label || effFreq}</span>
                      {emp.payFrequencyOverride && (
                        <div className="cell-sub" style={{ color: 'var(--accent)' }}>Custom override</div>
                      )}
                    </td>
                    <td className="tabular" style={{ whiteSpace: 'nowrap' }}>
                      <div>{remaining} / {emp.holidayAllowance} days</div>
                      <div className="cell-sub">{emp.holidayPayMultiplier}x holiday rate</div>
                    </td>
                    <td>
                      <span
                        className={`badge ${
                          emp.status === 'Active'
                            ? 'badge-success'
                            : emp.status === 'On Leave'
                            ? 'badge-warning'
                            : 'badge-neutral'
                        }`}
                      >
                        {emp.status}
                      </span>
                    </td>
                    <td className="text-right" onClick={(e) => e.stopPropagation()}>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => openEdit(emp)}
                      >
                        <IconEdit size={14} /> Edit
                      </button>
                    </td>
                  </tr>
                );
              })}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={7}>
                    <div className="empty-state">
                      <h3>No matching employees</h3>
                      <p>Adjust your search filters or add a new team member to get started.</p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {selectedEmp && (
        <Drawer
          title={selectedEmp.fullName}
          subtitle={`${selectedEmp.code} · ${selectedEmp.designation}`}
          onClose={() => setSelectedEmp(null)}
          footer={
            <>
              {selectedEmp.status !== 'Inactive' && (
                <button
                  type="button"
                  className="btn btn-danger"
                  style={{ marginRight: 'auto' }}
                  onClick={() => {
                    onDeleteEmployee(selectedEmp.id);
                    setSelectedEmp(null);
                  }}
                >
                  Deactivate
                </button>
              )}
              <button type="button" className="btn btn-secondary" onClick={() => setSelectedEmp(null)}>
                Close
              </button>
              <button type="button" className="btn btn-primary" onClick={() => openEdit(selectedEmp)}>
                <IconEdit size={14} /> Edit record
              </button>
            </>
          }
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 22 }}>
            <div className="avatar lg">{getInitials(selectedEmp.fullName)}</div>
            <div>
              <div style={{ fontSize: 16, fontWeight: 600 }}>{selectedEmp.fullName}</div>
              <div className="text-muted" style={{ fontSize: 13 }}>{selectedEmp.email}</div>
              <div style={{ marginTop: 6, display: 'flex', gap: 6 }}>
                <span className={`badge ${selectedEmp.status === 'Active' ? 'badge-success' : selectedEmp.status === 'On Leave' ? 'badge-warning' : 'badge-neutral'}`}>
                  {selectedEmp.status}
                </span>
                <span className="badge badge-neutral">{selectedEmp.employmentType}</span>
              </div>
            </div>
          </div>

          <div className="stack" style={{ gap: 22 }}>
            <div>
              <div className="detail-item-label" style={{ marginBottom: 10 }}>Role &amp; Employment</div>
              <div className="detail-list">
                <div>
                  <div className="detail-item-label">Department</div>
                  <div className="detail-item-value">{selectedEmp.department}</div>
                </div>
                <div>
                  <div className="detail-item-label">Joining Date</div>
                  <div className="detail-item-value">{formatDate(selectedEmp.joiningDate)}</div>
                </div>
                <div>
                  <div className="detail-item-label">Phone</div>
                  <div className="detail-item-value">{selectedEmp.phone || '—'}</div>
                </div>
                <div>
                  <div className="detail-item-label">Pay Schedule</div>
                  <div className="detail-item-value">
                    {FREQUENCIES[selectedEmp.payFrequencyOverride || tenant.settings.defaultFrequency]?.label}
                  </div>
                </div>
              </div>
            </div>

            <div style={{ borderTop: '1px solid var(--border)', paddingTop: 18 }}>
              <div className="detail-item-label" style={{ marginBottom: 10 }}>Compensation &amp; Holiday Pay</div>
              <div className="detail-list">
                <div>
                  <div className="detail-item-label">Base Rate</div>
                  <div className="detail-item-value tabular">
                    {selectedEmp.payType === 'hourly'
                      ? `${formatCurrency(selectedEmp.basePay, currency)} / hr`
                      : `${formatCurrency(selectedEmp.basePay, currency)} / yr`}
                  </div>
                </div>
                <div>
                  <div className="detail-item-label">Daily Holiday Base</div>
                  <div className="detail-item-value tabular">
                    {formatCurrency(getDailyRate(selectedEmp), currency)} / day
                  </div>
                </div>
                <div>
                  <div className="detail-item-label">Holiday Balance</div>
                  <div className="detail-item-value tabular">
                    {Math.max(0, selectedEmp.holidayAllowance - selectedEmp.holidayUsed)} of {selectedEmp.holidayAllowance} days left
                  </div>
                </div>
                <div>
                  <div className="detail-item-label">Holiday / OT Multipliers</div>
                  <div className="detail-item-value tabular">
                    {selectedEmp.holidayPayMultiplier}x / {selectedEmp.overtimeMultiplier}x
                  </div>
                </div>
              </div>
            </div>

            <div style={{ borderTop: '1px solid var(--border)', paddingTop: 18 }}>
              <div className="detail-item-label" style={{ marginBottom: 10 }}>Banking &amp; Tax</div>
              <div className="detail-list">
                <div>
                  <div className="detail-item-label">Bank</div>
                  <div className="detail-item-value">{selectedEmp.bankName || '—'}</div>
                </div>
                <div>
                  <div className="detail-item-label">Account Number</div>
                  <div className="detail-item-value mono">{maskAccount(selectedEmp.bankLast4)}</div>
                </div>
                <div>
                  <div className="detail-item-label">Tax ID</div>
                  <div className="detail-item-value mono">{selectedEmp.taxId || '—'}</div>
                </div>
                <div>
                  <div className="detail-item-label">Default Tax Rate</div>
                  <div className="detail-item-value tabular">{selectedEmp.taxRate}%</div>
                </div>
              </div>
            </div>

            <div style={{ borderTop: '1px solid var(--border)', paddingTop: 18 }}>
              <div className="detail-item-label">Emergency Contact</div>
              <div className="detail-item-value">{selectedEmp.emergencyContact || 'Not recorded'}</div>
            </div>
          </div>
        </Drawer>
      )}

      {modalOpen && (
        <Modal
          title={editingId ? 'Edit employee record' : 'Add new employee'}
          subtitle="Record designation, compensation, holiday pay rules, and deposit details."
          size="lg"
          onClose={() => setModalOpen(false)}
          footer={
            <>
              <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>
                Cancel
              </button>
              <button type="submit" form="employee-form" className="btn btn-primary">
                {editingId ? 'Save changes' : 'Create employee'}
              </button>
            </>
          }
        >
          <form id="employee-form" className="form-grid" onSubmit={handleSubmit}>
            <div className="form-section-title">Personal &amp; Role Details</div>
            <div className="field">
              <label htmlFor="emp-name">Full name *</label>
              <input id="emp-name" className="input" value={form.fullName} onChange={updateField('fullName')} required />
            </div>
            <div className="field">
              <label htmlFor="emp-email">Work email *</label>
              <input id="emp-email" className="input" type="email" value={form.email} onChange={updateField('email')} required />
            </div>
            <div className="field">
              <label htmlFor="emp-desig">Designation *</label>
              <input id="emp-desig" className="input" value={form.designation} onChange={updateField('designation')} placeholder="e.g. Shift Supervisor" required />
            </div>
            <div className="field">
              <label htmlFor="emp-dept">Department</label>
              <input id="emp-dept" className="input" value={form.department} onChange={updateField('department')} placeholder="e.g. Operations" />
            </div>
            <div className="field">
              <label htmlFor="emp-type">Employment type</label>
              <select id="emp-type" className="select" value={form.employmentType} onChange={updateField('employmentType')}>
                <option value="Full-time">Full-time</option>
                <option value="Part-time">Part-time</option>
                <option value="Contractor">Contractor</option>
              </select>
            </div>
            <div className="field">
              <label htmlFor="emp-status">Status</label>
              <select id="emp-status" className="select" value={form.status} onChange={updateField('status')}>
                <option value="Active">Active</option>
                <option value="On Leave">On Leave</option>
                <option value="Inactive">Inactive</option>
              </select>
            </div>
            <div className="field">
              <label htmlFor="emp-phone">Phone</label>
              <input id="emp-phone" className="input" value={form.phone} onChange={updateField('phone')} placeholder="(555) 123-4567" />
            </div>
            <div className="field">
              <label htmlFor="emp-join">Joining date</label>
              <input id="emp-join" className="input" type="date" value={form.joiningDate} onChange={updateField('joiningDate')} />
            </div>

            <div className="form-section-title">Compensation &amp; Payment Frequency</div>
            <div className="field">
              <label htmlFor="emp-paytype">Pay basis</label>
              <select id="emp-paytype" className="select" value={form.payType} onChange={updateField('payType')}>
                <option value="salary">Annual Salary</option>
                <option value="hourly">Hourly Rate</option>
              </select>
            </div>
            <div className="field">
              <label htmlFor="emp-basepay">
                {form.payType === 'hourly' ? `Hourly rate (${currency}) *` : `Annual salary (${currency}) *`}
              </label>
              <input
                id="emp-basepay"
                className="input tabular"
                type="number"
                step="0.01"
                min="0"
                value={form.basePay}
                onChange={updateField('basePay')}
                placeholder={form.payType === 'hourly' ? '26.00' : '64000'}
                required
              />
            </div>
            <div className="field">
              <label htmlFor="emp-freq">Pay frequency override</label>
              <select id="emp-freq" className="select" value={form.payFrequencyOverride} onChange={updateField('payFrequencyOverride')}>
                <option value="">Use company default ({FREQUENCIES[tenant.settings.defaultFrequency]?.label})</option>
                <option value="weekly">Weekly</option>
                <option value="biweekly">Bi-weekly</option>
                <option value="semimonthly">Semi-monthly</option>
                <option value="monthly">Monthly</option>
              </select>
            </div>
            <div className="field">
              <label htmlFor="emp-tax">Tax withholding (%)</label>
              <input id="emp-tax" className="input tabular" type="number" step="0.5" min="0" max="60" value={form.taxRate} onChange={updateField('taxRate')} />
            </div>

            <div className="form-section-title">Holiday Pay &amp; Overtime</div>
            <div className="field">
              <label htmlFor="emp-hol-days">Annual holiday allowance (days)</label>
              <input id="emp-hol-days" className="input tabular" type="number" min="0" max="60" value={form.holidayAllowance} onChange={updateField('holidayAllowance')} />
            </div>
            <div className="field">
              <label htmlFor="emp-hol-used">Holiday days used</label>
              <input id="emp-hol-used" className="input tabular" type="number" min="0" max="60" value={form.holidayUsed} onChange={updateField('holidayUsed')} />
            </div>
            <div className="field">
              <label htmlFor="emp-hol-mult">Holiday pay multiplier</label>
              <select id="emp-hol-mult" className="select" value={form.holidayPayMultiplier} onChange={updateField('holidayPayMultiplier')}>
                <option value="1">1.0x (Regular day rate)</option>
                <option value="1.5">1.5x (Time and a half)</option>
                <option value="2">2.0x (Double pay)</option>
              </select>
            </div>
            <div className="field">
              <label htmlFor="emp-ot-mult">Overtime multiplier</label>
              <select id="emp-ot-mult" className="select" value={form.overtimeMultiplier} onChange={updateField('overtimeMultiplier')}>
                <option value="1">1.0x</option>
                <option value="1.5">1.5x (Standard OT)</option>
                <option value="2">2.0x (Double OT)</option>
              </select>
            </div>

            <div className="form-section-title">Banking &amp; Emergency Contact</div>
            <div className="field">
              <label htmlFor="emp-bank">Bank name</label>
              <input id="emp-bank" className="input" value={form.bankName} onChange={updateField('bankName')} placeholder="e.g. Mercury Checking" />
            </div>
            <div className="field">
              <label htmlFor="emp-acct">Account last 4 digits</label>
              <input id="emp-acct" className="input mono" maxLength={4} value={form.bankLast4} onChange={updateField('bankLast4')} placeholder="4821" />
            </div>
            <div className="field">
              <label htmlFor="emp-taxid">Tax ID / SSN (masked)</label>
              <input id="emp-taxid" className="input mono" value={form.taxId} onChange={updateField('taxId')} placeholder="•••-••-1234" />
            </div>
            <div className="field">
              <label htmlFor="emp-emerg">Emergency contact</label>
              <input id="emp-emerg" className="input" value={form.emergencyContact} onChange={updateField('emergencyContact')} placeholder="Name · phone" />
            </div>

            {formError && <div className="field-error span-2" role="alert">{formError}</div>}
          </form>
        </Modal>
      )}
    </div>
  );
}
