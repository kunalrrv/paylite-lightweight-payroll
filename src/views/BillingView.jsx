import React from 'react';
import { PLANS } from '../data/seedData';
import { getPlanById } from '../services/store';
import { IconCheck } from '../components/Icons';
import { formatDate } from '../utils/payrollCalc';

export function BillingView({ tenant, activeEmployeesCount, invoices, onChangePlan }) {
  const currentPlan = getPlanById(tenant.planId);
  const usagePct = Math.min(100, Math.round((activeEmployeesCount / currentPlan.maxEmployees) * 100));

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Subscription &amp; Billing</h1>
          <p className="page-subtitle">
            Simple flat monthly pricing per workspace. Upgrade or downgrade anytime.
          </p>
        </div>
        <span className="badge badge-success">{tenant.subscriptionStatus}</span>
      </div>

      <section className="card" style={{ marginBottom: 22 }}>
        <div className="card-body">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16, flexWrap: 'wrap' }}>
            <div>
              <div className="detail-item-label">Current monthly plan</div>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, marginTop: 4 }}>
                <h2 style={{ fontSize: 22 }}>{currentPlan.name}</h2>
                <span className="tabular text-muted" style={{ fontSize: 15 }}>
                  ${currentPlan.priceMonthly} / month
                </span>
              </div>
              <p className="cell-sub" style={{ marginTop: 4 }}>
                Next renewal on {formatDate(tenant.nextBillingDate)} · Charged automatically per billing cycle
              </p>
            </div>
            <div style={{ minWidth: 240 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, marginBottom: 6 }}>
                <span className="text-muted">Active employee seats</span>
                <strong className="tabular">{activeEmployeesCount} / {currentPlan.maxEmployees}</strong>
              </div>
              <div className="progress-track">
                <div
                  className={`progress-fill ${usagePct >= 100 ? 'danger' : usagePct >= 80 ? 'warning' : ''}`}
                  style={{ width: `${usagePct}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="plans-grid" style={{ marginBottom: 24 }}>
        {PLANS.map((plan) => {
          const isCurrent = plan.id === tenant.planId;
          const tooSmall = activeEmployeesCount > plan.maxEmployees;
          return (
            <div key={plan.id} className={`plan-card ${isCurrent ? 'current' : ''}`}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <h3>{plan.name}</h3>
                  {isCurrent && <span className="badge badge-accent">Current</span>}
                </div>
                <p className="cell-sub" style={{ marginTop: 4 }}>{plan.tagline}</p>
              </div>
              <div className="plan-price">
                ${plan.priceMonthly}
                <span> / month</span>
              </div>
              <ul className="plan-features">
                {plan.features.map((feat) => (
                  <li key={feat}>
                    <IconCheck size={14} />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>
              <button
                type="button"
                className={`btn ${isCurrent ? 'btn-secondary' : 'btn-primary'} btn-block`}
                disabled={isCurrent || tooSmall}
                onClick={() => onChangePlan(plan.id)}
              >
                {isCurrent
                  ? 'Active plan'
                  : tooSmall
                  ? `Needs ≤ ${plan.maxEmployees} seats`
                  : plan.priceMonthly > currentPlan.priceMonthly
                  ? `Upgrade to ${plan.name}`
                  : `Switch to ${plan.name}`}
              </button>
            </div>
          );
        })}
      </div>

      <section className="card">
        <div className="card-header">
          <h3>Billing history</h3>
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Invoice</th>
                <th>Billing Period</th>
                <th>Plan</th>
                <th>Date</th>
                <th className="text-right">Amount</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {invoices.map((inv) => (
                <tr key={inv.id}>
                  <td className="mono">{inv.number}</td>
                  <td>{inv.period}</td>
                  <td>{inv.planName} Monthly</td>
                  <td className="tabular text-muted">{formatDate(inv.date)}</td>
                  <td className="text-right tabular" style={{ fontWeight: 500 }}>${inv.amount}.00</td>
                  <td><span className="badge badge-success">{inv.status}</span></td>
                </tr>
              ))}
              {invoices.length === 0 && (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', padding: 24, color: 'var(--ink-tertiary)' }}>
                    No invoices generated yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
