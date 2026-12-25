import React, { useState } from 'react';
import { Modal } from '../components/Modal';
import { ROLE_LABELS } from '../data/seedData';
import { IconPlus } from '../components/Icons';
import { FREQUENCIES, REGULAR_FREQUENCIES, getInitials } from '../utils/payrollCalc';

export function SettingsView({ tenant, canEdit, onSaveSettings }) {
  const [name, setName] = useState(tenant.name);
  const [location, setLocation] = useState(tenant.location || '');
  const [taxId, setTaxId] = useState(tenant.taxId || '');
  const [currency, setCurrency] = useState(tenant.currency || 'USD');
  const [defaultFrequency, setDefaultFrequency] = useState(tenant.settings.defaultFrequency);
  const [payDayLabel, setPayDayLabel] = useState(tenant.settings.payDayLabel || '');
  const [defaultTaxRate, setDefaultTaxRate] = useState(tenant.settings.defaultTaxRate);
  const [overtimeMultiplier, setOvertimeMultiplier] = useState(tenant.settings.overtimeMultiplier);
  const [holidayMultiplier, setHolidayMultiplier] = useState(tenant.settings.holidayMultiplier);
  const [defaultHolidayDays, setDefaultHolidayDays] = useState(tenant.settings.defaultHolidayDays ?? 18);

  function handleSubmit(e) {
    e.preventDefault();
    onSaveSettings({
      name: name.trim() || tenant.name,
      location: location.trim(),
      taxId: taxId.trim(),
      currency,
      settings: {
        defaultFrequency,
        payDayLabel: payDayLabel.trim(),
        defaultTaxRate: Number(defaultTaxRate) || 0,
        overtimeMultiplier: Number(overtimeMultiplier) || 1.5,
        holidayMultiplier: Number(holidayMultiplier) || 1,
        defaultHolidayDays: Number(defaultHolidayDays) || 0,
      },
    });
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>{canEdit ? 'Settings & Pay Frequency' : 'Pay Schedule'}</h1>
          <p className="page-subtitle">
            {canEdit
              ? 'Configure company details, default payment frequency, and holiday pay rules.'
              : 'View your company’s payment frequency and payroll calculation rules.'}
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="stack">
        <section className="card">
          <div className="card-header">
            <div>
              <h3>Payment frequency</h3>
              <p className="cell-sub">Used as the default cadence when generating payroll. You can override per employee or run off-cycle anytime.</p>
            </div>
          </div>
          <div className="card-body">
            <div className="form-grid" style={{ gridTemplateColumns: 'repeat(4, minmax(0, 1fr))' }}>
              {REGULAR_FREQUENCIES.map((freqKey) => {
                const freq = FREQUENCIES[freqKey];
                const active = defaultFrequency === freqKey;
                return (
                  <button
                    key={freqKey}
                    type="button"
                    disabled={!canEdit}
                    className={`plan-option ${active ? 'selected' : ''}`}
                    style={{ padding: '14px 12px', textAlign: 'left' }}
                    onClick={() => setDefaultFrequency(freqKey)}
                  >
                    <strong style={{ fontSize: 14 }}>{freq.label}</strong>
                    <span>{freq.description}</span>
                  </button>
                );
              })}
            </div>

            <div className="form-grid" style={{ marginTop: 18 }}>
              <div className="field">
                <label htmlFor="set-payday">Payday description</label>
                <input
                  id="set-payday"
                  className="input"
                  disabled={!canEdit}
                  value={payDayLabel}
                  onChange={(e) => setPayDayLabel(e.target.value)}
                  placeholder="e.g. Every other Friday"
                />
              </div>
              <div className="field">
                <label htmlFor="set-currency">Payroll currency</label>
                <select
                  id="set-currency"
                  className="select"
                  disabled={!canEdit}
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value)}
                >
                  <option value="USD">USD ($)</option>
                  <option value="EUR">EUR (€)</option>
                  <option value="GBP">GBP (£)</option>
                  <option value="CAD">CAD ($)</option>
                  <option value="INR">INR (₹)</option>
                </select>
              </div>
            </div>
          </div>
        </section>

        <section className="card">
          <div className="card-header">
            <h3>Default pay &amp; holiday rules</h3>
          </div>
          <div className="card-body">
            <div className="form-grid">
              <div className="field">
                <label htmlFor="set-tax">Default tax withholding (%)</label>
                <input
                  id="set-tax"
                  className="input tabular"
                  type="number"
                  min="0"
                  max="60"
                  step="0.5"
                  disabled={!canEdit}
                  value={defaultTaxRate}
                  onChange={(e) => setDefaultTaxRate(e.target.value)}
                />
              </div>
              <div className="field">
                <label htmlFor="set-hol-days">Default annual holiday days</label>
                <input
                  id="set-hol-days"
                  className="input tabular"
                  type="number"
                  min="0"
                  max="60"
                  disabled={!canEdit}
                  value={defaultHolidayDays}
                  onChange={(e) => setDefaultHolidayDays(e.target.value)}
                />
              </div>
              <div className="field">
                <label htmlFor="set-hol-mult">Holiday pay multiplier</label>
                <select
                  id="set-hol-mult"
                  className="select"
                  disabled={!canEdit}
                  value={holidayMultiplier}
                  onChange={(e) => setHolidayMultiplier(e.target.value)}
                >
                  <option value="1">1.0x (Standard rate)</option>
                  <option value="1.5">1.5x (Time and a half)</option>
                  <option value="2">2.0x (Double pay)</option>
                </select>
              </div>
              <div className="field">
                <label htmlFor="set-ot-mult">Overtime multiplier</label>
                <select
                  id="set-ot-mult"
                  className="select"
                  disabled={!canEdit}
                  value={overtimeMultiplier}
                  onChange={(e) => setOvertimeMultiplier(e.target.value)}
                >
                  <option value="1">1.0x</option>
                  <option value="1.5">1.5x (Standard OT)</option>
                  <option value="2">2.0x (Double OT)</option>
                </select>
              </div>
            </div>
          </div>
        </section>

        <section className="card">
          <div className="card-header">
            <h3>Company profile</h3>
          </div>
          <div className="card-body">
            <div className="form-grid three">
              <div className="field">
                <label htmlFor="set-name">Legal company name</label>
                <input id="set-name" className="input" disabled={!canEdit} value={name} onChange={(e) => setName(e.target.value)} />
              </div>
              <div className="field">
                <label htmlFor="set-loc">Location</label>
                <input id="set-loc" className="input" disabled={!canEdit} value={location} onChange={(e) => setLocation(e.target.value)} />
              </div>
              <div className="field">
                <label htmlFor="set-ein">Tax ID / Registration</label>
                <input id="set-ein" className="input mono" disabled={!canEdit} value={taxId} onChange={(e) => setTaxId(e.target.value)} />
              </div>
            </div>
          </div>
        </section>

        {canEdit && (
          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button type="submit" className="btn btn-primary">Save settings</button>
          </div>
        )}
      </form>
    </div>
  );
}

export function TeamAccessView({ tenant, tenantUsers, employees, onInviteUser, onChangeUserRole }) {
  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('HR_MANAGER');
  const [employeeId, setEmployeeId] = useState(employees[0]?.id || '');

  function handleInvite(e) {
    e.preventDefault();
    if (!name.trim() || !email.trim()) return;
    const invited = onInviteUser({
      name: name.trim(),
      email: email.trim(),
      role,
      employeeId: role === 'EMPLOYEE' ? employeeId : null,
      title: employees.find((emp) => emp.id === employeeId)?.designation || ROLE_LABELS[role],
    });
    if (!invited) return;
    setName('');
    setEmail('');
    setModalOpen(false);
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Team Access &amp; Roles</h1>
          <p className="page-subtitle">
            Control who can manage {tenant.name}&apos;s payroll, employees, and billing.
          </p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => setModalOpen(true)}>
          <IconPlus size={15} /> Invite member
        </button>
      </div>

      <section className="card">
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>User</th>
                <th>Workspace Role</th>
                <th>Visible Modules</th>
                <th className="text-right">Change Role</th>
              </tr>
            </thead>
            <tbody>
              {tenantUsers.map((u) => (
                <tr key={u.id}>
                  <td>
                    <div className="cell-primary">
                      <div className="avatar sm">{getInitials(u.name)}</div>
                      <div>
                        <div className="cell-title">{u.name}</div>
                        <div className="cell-sub">{u.email}</div>
                      </div>
                    </div>
                  </td>
                  <td>
                    <span className={`badge ${u.role === 'COMPANY_ADMIN' ? 'badge-accent' : u.role === 'HR_MANAGER' ? 'badge-success' : 'badge-neutral'}`}>
                      {ROLE_LABELS[u.role]}
                    </span>
                  </td>
                  <td className="text-muted" style={{ fontSize: 12.5 }}>
                    {u.role === 'COMPANY_ADMIN'
                      ? 'Employees, Payroll, Leave, Settings, Billing, Access'
                      : u.role === 'HR_MANAGER'
                      ? 'Employees, Payroll Runs, Holiday & Leave, Pay Schedule'
                      : 'My Overview, My Payslips, Holiday Requests, My Profile'}
                  </td>
                  <td className="text-right">
                    <select
                      className="select"
                      style={{ width: 160, display: 'inline-block' }}
                      value={u.role}
                      onChange={(e) => onChangeUserRole(u.id, e.target.value)}
                    >
                      <option value="COMPANY_ADMIN">Company Admin</option>
                      <option value="HR_MANAGER">HR Manager</option>
                      <option value="EMPLOYEE">Employee</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {modalOpen && (
        <Modal
          title="Invite team member"
          subtitle="Demo password for newly invited accounts is set to demo123."
          onClose={() => setModalOpen(false)}
          footer={
            <>
              <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>
                Cancel
              </button>
              <button type="submit" form="invite-form" className="btn btn-primary">
                Add access
              </button>
            </>
          }
        >
          <form id="invite-form" className="form-grid" onSubmit={handleInvite}>
            <div className="field">
              <label htmlFor="inv-name">Full name</label>
              <input id="inv-name" className="input" value={name} onChange={(e) => setName(e.target.value)} required />
            </div>
            <div className="field">
              <label htmlFor="inv-email">Work email</label>
              <input id="inv-email" className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </div>
            <div className="field span-2">
              <label htmlFor="inv-role">Role</label>
              <select id="inv-role" className="select" value={role} onChange={(e) => setRole(e.target.value)}>
                <option value="COMPANY_ADMIN">Company Admin (full access + billing)</option>
                <option value="HR_MANAGER">HR Manager (employees + payroll + leave)</option>
                <option value="EMPLOYEE">Employee (self-service payslips &amp; leave)</option>
              </select>
            </div>
            {role === 'EMPLOYEE' && (
              <div className="field span-2">
                <label htmlFor="inv-emp">Link to employee record</label>
                <select id="inv-emp" className="select" value={employeeId} onChange={(e) => setEmployeeId(e.target.value)}>
                  {employees.map((emp) => (
                    <option key={emp.id} value={emp.id}>{emp.fullName} — {emp.designation}</option>
                  ))}
                </select>
              </div>
            )}
          </form>
        </Modal>
      )}
    </div>
  );
}
