import React, { useState } from 'react';
import { Modal } from '../components/Modal';
import { PLANS } from '../data/seedData';
import { getPlanById, getTenantActiveEmployeeCount } from '../services/store';
import { IconPlus } from '../components/Icons';
import { FREQUENCIES, formatDate } from '../utils/payrollCalc';

export function SuperAdminView({
  section,
  state,
  onCreateTenant,
  onToggleTenantStatus,
  onImpersonateTenant,
}) {
  const [modalOpen, setModalOpen] = useState(false);
  const [companyName, setCompanyName] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [ownerEmail, setOwnerEmail] = useState('');
  const [industry, setIndustry] = useState('');
  const [planId, setPlanId] = useState('starter');
  const [frequency, setFrequency] = useState('biweekly');

  const activeTenants = state.tenants.filter((t) => t.subscriptionStatus === 'Active');
  const mrr = activeTenants.reduce((sum, t) => sum + getPlanById(t.planId).priceMonthly, 0);
  const totalSeats = state.employees.filter((e) => e.status !== 'Inactive').length;
  const totalRuns = state.payrollRuns.filter((r) => r.status === 'Paid').length;

  function handleCreate(e) {
    e.preventDefault();
    if (!companyName.trim() || !ownerName.trim() || !ownerEmail.trim()) return;
    onCreateTenant({
      companyName: companyName.trim(),
      ownerName: ownerName.trim(),
      email: ownerEmail.trim(),
      password: 'demo123',
      industry: industry.trim() || 'Small Business',
      planId,
      frequency,
    });
    setCompanyName('');
    setOwnerName('');
    setOwnerEmail('');
    setIndustry('');
    setModalOpen(false);
  }

  if (section === 'platform-billing') {
    return (
      <div>
        <div className="page-header">
          <div>
            <h1>Platform Plans &amp; Invoices</h1>
            <p className="page-subtitle">Monthly SaaS subscription tiers and revenue across all tenants.</p>
          </div>
        </div>

        <div className="plans-grid" style={{ marginBottom: 24 }}>
          {PLANS.map((plan) => {
            const count = state.tenants.filter((t) => t.planId === plan.id).length;
            return (
              <div key={plan.id} className="plan-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <h3>{plan.name}</h3>
                  <span className="badge badge-neutral">{count} tenant{count === 1 ? '' : 's'}</span>
                </div>
                <div className="plan-price">${plan.priceMonthly}<span> / month</span></div>
                <p className="cell-sub">Up to {plan.maxEmployees} active employees per tenant.</p>
                <div className="text-muted tabular" style={{ fontSize: 13, fontWeight: 500 }}>
                  Monthly revenue: ${count * plan.priceMonthly}
                </div>
              </div>
            );
          })}
        </div>

        <section className="card">
          <div className="card-header"><h3>Recent tenant invoices</h3></div>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Invoice</th>
                  <th>Tenant</th>
                  <th>Plan</th>
                  <th>Period</th>
                  <th className="text-right">Amount</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {state.invoices.map((inv) => {
                  const tenant = state.tenants.find((t) => t.id === inv.tenantId);
                  return (
                    <tr key={inv.id}>
                      <td className="mono">{inv.number}</td>
                      <td>{tenant?.name || inv.tenantId}</td>
                      <td>{inv.planName}</td>
                      <td>{inv.period}</td>
                      <td className="text-right tabular">${inv.amount}.00</td>
                      <td><span className="badge badge-success">{inv.status}</span></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    );
  }

  if (section === 'platform-audit') {
    return (
      <div>
        <div className="page-header">
          <div>
            <h1>Platform Audit Log</h1>
            <p className="page-subtitle">Cross-tenant security and payroll processing activity.</p>
          </div>
        </div>
        <section className="card">
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Timestamp</th>
                  <th>Tenant</th>
                  <th>Actor</th>
                  <th>Activity</th>
                </tr>
              </thead>
              <tbody>
                {state.auditLog.map((entry) => {
                  const tenant = state.tenants.find((t) => t.id === entry.tenantId);
                  return (
                    <tr key={entry.id}>
                      <td className="mono text-muted">{entry.timestamp}</td>
                      <td>{tenant?.name || 'Platform'}</td>
                      <td style={{ fontWeight: 500 }}>{entry.actor}</td>
                      <td>{entry.action}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    );
  }

  // Overview or Tenants
  return (
    <div>
      <div className="page-header">
        <div>
          <h1>{section === 'platform-tenants' ? 'Tenant Companies' : 'Platform Overview'}</h1>
          <p className="page-subtitle">Multi-tenant SaaS control panel for Paylite subscriptions and companies.</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={() => setModalOpen(true)}>
          <IconPlus size={15} /> Create tenant
        </button>
      </div>

      {section !== 'platform-tenants' && (
        <div className="metrics-grid">
          <div className="metric-card">
            <div className="metric-label">Monthly recurring revenue</div>
            <div className="metric-value">${mrr}</div>
            <div className="metric-foot">Across {activeTenants.length} active companies</div>
          </div>
          <div className="metric-card">
            <div className="metric-label">Total tenants</div>
            <div className="metric-value">{state.tenants.length}</div>
            <div className="metric-foot">Isolated workspaces</div>
          </div>
          <div className="metric-card">
            <div className="metric-label">Active employee seats</div>
            <div className="metric-value">{totalSeats}</div>
            <div className="metric-foot">Managed on Paylite</div>
          </div>
          <div className="metric-card">
            <div className="metric-label">Completed pay runs</div>
            <div className="metric-value">{totalRuns}</div>
            <div className="metric-foot">All-time processed</div>
          </div>
        </div>
      )}

      <section className="card">
        <div className="card-header">
          <h3>Active &amp; managed tenants</h3>
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Company</th>
                <th>Monthly Plan</th>
                <th>Pay Frequency</th>
                <th className="text-right">Employees</th>
                <th>Next Billing</th>
                <th>Status</th>
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {state.tenants.map((tenant) => {
                const plan = getPlanById(tenant.planId);
                const empCount = getTenantActiveEmployeeCount(state, tenant.id);
                return (
                  <tr key={tenant.id}>
                    <td style={{ minWidth: 210 }}>
                      <div className="cell-title" style={{ whiteSpace: 'nowrap' }}>{tenant.name}</div>
                      <div className="cell-sub">{tenant.industry} · {tenant.location}</div>
                    </td>
                    <td style={{ whiteSpace: 'nowrap' }}>
                      <div className="cell-title">{plan.name}</div>
                      <div className="cell-sub tabular">${plan.priceMonthly}/mo</div>
                    </td>
                    <td style={{ whiteSpace: 'nowrap' }}>{FREQUENCIES[tenant.settings.defaultFrequency]?.label}</td>
                    <td className="text-right tabular" style={{ whiteSpace: 'nowrap' }}>{empCount} / {plan.maxEmployees}</td>
                    <td className="tabular text-muted" style={{ whiteSpace: 'nowrap' }}>{formatDate(tenant.nextBillingDate)}</td>
                    <td>
                      <span className={`badge ${tenant.subscriptionStatus === 'Active' ? 'badge-success' : 'badge-danger'}`}>
                        {tenant.subscriptionStatus}
                      </span>
                    </td>
                    <td className="text-right" style={{ whiteSpace: 'nowrap' }}>
                      <div className="cell-actions">
                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          onClick={() => onImpersonateTenant(tenant.id)}
                        >
                          Open workspace
                        </button>
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          onClick={() => onToggleTenantStatus(tenant.id)}
                        >
                          {tenant.subscriptionStatus === 'Active' ? 'Suspend' : 'Activate'}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {modalOpen && (
        <Modal
          title="Create new tenant workspace"
          subtitle="Provisions an isolated company workspace and Company Admin login (password: demo123)."
          onClose={() => setModalOpen(false)}
          footer={
            <>
              <button type="button" className="btn btn-secondary" onClick={() => setModalOpen(false)}>
                Cancel
              </button>
              <button type="submit" form="tenant-form" className="btn btn-primary">
                Provision tenant
              </button>
            </>
          }
        >
          <form id="tenant-form" className="form-grid" onSubmit={handleCreate}>
            <div className="field span-2">
              <label htmlFor="tn-name">Company name</label>
              <input id="tn-name" className="input" value={companyName} onChange={(e) => setCompanyName(e.target.value)} required />
            </div>
            <div className="field">
              <label htmlFor="tn-ind">Industry</label>
              <input id="tn-ind" className="input" value={industry} onChange={(e) => setIndustry(e.target.value)} placeholder="e.g. Boutique Gym" />
            </div>
            <div className="field">
              <label htmlFor="tn-freq">Default frequency</label>
              <select id="tn-freq" className="select" value={frequency} onChange={(e) => setFrequency(e.target.value)}>
                <option value="weekly">Weekly</option>
                <option value="biweekly">Bi-weekly</option>
                <option value="semimonthly">Semi-monthly</option>
                <option value="monthly">Monthly</option>
              </select>
            </div>
            <div className="field">
              <label htmlFor="tn-owner">Admin name</label>
              <input id="tn-owner" className="input" value={ownerName} onChange={(e) => setOwnerName(e.target.value)} required />
            </div>
            <div className="field">
              <label htmlFor="tn-email">Admin email</label>
              <input id="tn-email" className="input" type="email" value={ownerEmail} onChange={(e) => setOwnerEmail(e.target.value)} required />
            </div>
            <div className="field span-2">
              <label htmlFor="tn-plan">Subscription plan</label>
              <select id="tn-plan" className="select" value={planId} onChange={(e) => setPlanId(e.target.value)}>
                {PLANS.map((p) => (
                  <option key={p.id} value={p.id}>{p.name} — ${p.priceMonthly}/month (up to {p.maxEmployees} employees)</option>
                ))}
              </select>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
