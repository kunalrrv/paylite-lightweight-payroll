import React, { useMemo, useState } from 'react';
import { PLANS, ROLE_LABELS } from '../data/seedData';
import {
  BrandMark,
  IconArrowRight,
  IconBilling,
  IconCalendar,
  IconCheck,
  IconFileText,
  IconMenu,
  IconPayroll,
  IconShield,
  IconUsers,
  IconX,
} from '../components/Icons';
import { formatCurrency } from '../utils/payrollCalc';

const HERO_SAMPLE_TEAM = [
  { name: 'Sam Patel', role: 'Head Roaster', annual: 65000, holidayMult: 1.5, taxRate: 18 },
  { name: 'Nadia Okafor', role: 'Wholesale Mgr', annual: 68000, holidayMult: 1.5, taxRate: 18 },
  { name: 'Hana Takahashi', role: 'QA Specialist', annual: 58000, holidayMult: 1.5, taxRate: 17 },
];

const FEATURES = [
  {
    icon: IconUsers,
    title: 'Complete employee records',
    desc: 'Store designations, departments, salary or hourly pay, holiday allowances, masked banking, and emergency contacts in one calm directory.',
  },
  {
    icon: IconPayroll,
    title: 'On-demand payroll runs',
    desc: 'No waiting on rigid cutoffs. Generate regular or off-cycle payroll anytime, adjust holiday days, overtime, or bonuses, and save drafts before approving.',
  },
  {
    icon: IconCalendar,
    title: 'Flexible payment frequencies',
    desc: 'Set Weekly, Bi-weekly, Semi-monthly, or Monthly defaults per company—with per-employee schedule overrides for mixed salaried and hourly teams.',
  },
  {
    icon: IconShield,
    title: 'Strict role-based access',
    desc: 'Company Admins, HR Managers, Employees, and Platform Super Admins each see only the screens and records meant for their role.',
  },
  {
    icon: IconFileText,
    title: 'Executive printable payslips',
    desc: 'Every approved pay run automatically generates itemized statements employees can review and print or save as PDF from their own portal.',
  },
  {
    icon: IconBilling,
    title: 'True multi-tenant SaaS',
    desc: 'Each company lives in an isolated workspace on a transparent flat monthly plan with live seat limits, plan switching, and invoice history.',
  },
];

const ROLE_PREVIEWS = [
  {
    id: 'COMPANY_ADMIN',
    email: 'elena@harborcoffee.co',
    company: 'Harbor Coffee Roasters',
    tagline: 'Full operational visibility, pay settings, and subscription billing.',
    modules: ['Overview & payroll outlay', 'Employees (full CRUD)', 'Payroll runs & CSV export', 'Holiday & leave approvals', 'Settings & pay frequency', 'Subscription & team access'],
  },
  {
    id: 'HR_MANAGER',
    email: 'devon@harborcoffee.co',
    company: 'Harbor Coffee Roasters',
    tagline: 'Focused solely on people, schedules, and running payroll—without billing controls.',
    modules: ['Workspace overview', 'Employee records & holiday pay', 'On-demand payroll composer', 'Holiday & leave review queue', 'Read-only pay schedule', 'Billing & roles hidden'],
  },
  {
    id: 'EMPLOYEE',
    email: 'sam@harborcoffee.co',
    company: 'Harbor Coffee Roasters',
    tagline: 'A quiet self-service portal for pay statements, holiday balances, and time-off requests.',
    modules: ['Personal pay overview', 'Own itemized PDF payslips', 'Remaining holiday balance', 'Submit holiday/leave requests', 'Read-only profile & masked bank', 'No access to other salaries'],
  },
  {
    id: 'SUPER_ADMIN',
    email: 'maya@paylite.app',
    company: 'Paylite Platform',
    tagline: 'Run the multi-tenant SaaS business with MRR tracking and tenant workspace controls.',
    modules: ['Platform MRR overview', 'Create or suspend tenants', 'Preview tenant workspaces', 'Monthly plan breakdown', 'Cross-tenant invoices', 'Security audit log'],
  },
];

const TESTIMONIALS = [
  {
    quote: 'We ran payroll for 11 coffee shop staff out of a shared spreadsheet every second Friday. Switching to Paylite cut our prep time to ten minutes and finally eliminated holiday pay guesswork.',
    author: 'Hannah Morales',
    title: 'Owner, Oakridge Roastery & Cafe',
    detail: '11 employees · Bi-weekly',
  },
  {
    quote: 'What sold us was the restraint. We do not need a bloated enterprise suite—just clean records, flexible monthly pay runs, and a place our designers can grab their own payslips.',
    author: 'David Osei',
    title: 'Co-founder, Northbound Digital Studio',
    detail: '8 employees · Monthly',
  },
  {
    quote: 'Our bakers are paid weekly while managers sit on bi-weekly schedules. Per-employee frequency overrides and the separate HR role meant I could delegate payroll without exposing billing.',
    author: 'Meera Kulkarni',
    title: 'Operations Director, Cedar & Grain Bakery',
    detail: '22 employees · Weekly / Bi-weekly',
  },
];

export function MarketingView({ onOpenLogin, onOpenSignup, onLaunchDemo }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [previewFreq, setPreviewFreq] = useState('biweekly');
  const [includeHoliday, setIncludeHoliday] = useState(true);
  const [activeRoleId, setActiveRoleId] = useState('COMPANY_ADMIN');

  const previewRows = useMemo(() => {
    const periods = previewFreq === 'weekly' ? 52 : previewFreq === 'biweekly' ? 26 : 12;
    return HERO_SAMPLE_TEAM.map((person, idx) => {
      const base = person.annual / periods;
      const holidayDays = includeHoliday && idx === 0 ? 1 : 0;
      const daily = person.annual / 260;
      const holidayPay = holidayDays * daily * person.holidayMult;
      const gross = base + holidayPay;
      const tax = gross * (person.taxRate / 100);
      return {
        ...person,
        base,
        holidayDays,
        holidayPay,
        net: gross - tax,
      };
    });
  }, [previewFreq, includeHoliday]);

  const previewTotalNet = previewRows.reduce((sum, r) => sum + r.net, 0);
  const activeRole = ROLE_PREVIEWS.find((r) => r.id === activeRoleId) || ROLE_PREVIEWS[0];

  function scrollTo(id) {
    setMobileMenuOpen(false);
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  return (
    <div className="mkt-page">
      {/* Top Navigation */}
      <header className="mkt-nav">
        <div className="mkt-container mkt-nav-inner">
          <a
            href="#top"
            className="brand-mark-row"
            onClick={(e) => {
              e.preventDefault();
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          >
            <BrandMark size={28} />
            <span className="brand-name">Paylite</span>
          </a>

          <nav className="mkt-nav-links" aria-label="Marketing navigation">
            <button type="button" onClick={() => scrollTo('features')}>Features</button>
            <button type="button" onClick={() => scrollTo('roles')}>Roles</button>
            <button type="button" onClick={() => scrollTo('pricing')}>Pricing</button>
            <button type="button" onClick={() => scrollTo('testimonials')}>Testimonials</button>
          </nav>

          <div className="mkt-nav-actions">
            <button type="button" className="btn btn-ghost btn-sm" onClick={onOpenLogin}>
              Sign in
            </button>
            <button type="button" className="btn btn-primary btn-sm" onClick={() => onOpenSignup('starter')}>
              Start free workspace
            </button>
          </div>

          <button
            type="button"
            className="btn btn-ghost btn-icon mkt-mobile-toggle"
            aria-label={mobileMenuOpen ? 'Close navigation' : 'Open navigation'}
            onClick={() => setMobileMenuOpen((v) => !v)}
          >
            {mobileMenuOpen ? <IconX size={20} /> : <IconMenu size={20} />}
          </button>
        </div>

        {mobileMenuOpen && (
          <div className="mkt-mobile-menu">
            <button type="button" onClick={() => scrollTo('features')}>Features</button>
            <button type="button" onClick={() => scrollTo('roles')}>Roles</button>
            <button type="button" onClick={() => scrollTo('pricing')}>Pricing</button>
            <button type="button" onClick={() => scrollTo('testimonials')}>Testimonials</button>
            <div className="mkt-mobile-ctas">
              <button type="button" className="btn btn-secondary btn-block" onClick={onOpenLogin}>
                Sign in
              </button>
              <button type="button" className="btn btn-primary btn-block" onClick={() => onOpenSignup('starter')}>
                Start free workspace
              </button>
            </div>
          </div>
        )}
      </header>

      <main id="top">
        {/* Hero Section */}
        <section className="mkt-hero">
          <div className="mkt-container mkt-hero-grid">
            <div className="mkt-hero-copy">
              <h1>Simple payroll built for small companies.</h1>
              <p className="mkt-hero-lead">
                Replace manual spreadsheets with a lightweight, multi-tenant HRMS. Record employee compensation and holiday pay, choose any payment frequency, and generate payroll whenever your team is ready.
              </p>
              <div className="mkt-hero-ctas">
                <button type="button" className="btn btn-primary mkt-btn-lg" onClick={() => onOpenSignup('growth')}>
                  Create company workspace
                  <IconArrowRight size={16} />
                </button>
                <button type="button" className="btn btn-secondary mkt-btn-lg" onClick={() => onLaunchDemo('elena@harborcoffee.co')}>
                  Explore live demo
                </button>
              </div>
              <p className="mkt-hero-note">
                Flat monthly plans from $29/mo · No per-head surprises · Interactive demo accounts included
              </p>
            </div>

            {/* Interactive Live Product Preview */}
            <div className="mkt-preview-card" aria-label="Interactive payroll calculation preview">
              <div className="mkt-preview-head">
                <div>
                  <div className="detail-item-label">Interactive payroll preview</div>
                  <div className="mkt-preview-title">Harbor Coffee Roasters</div>
                </div>
                <span className="badge badge-success">On-demand</span>
              </div>

              <div className="mkt-preview-controls">
                <div className="tabs" role="tablist" aria-label="Preview payment frequency">
                  {[
                    { id: 'weekly', label: 'Weekly' },
                    { id: 'biweekly', label: 'Bi-weekly' },
                    { id: 'monthly', label: 'Monthly' },
                  ].map((freq) => (
                    <button
                      key={freq.id}
                      type="button"
                      role="tab"
                      aria-selected={previewFreq === freq.id}
                      className={`tab-btn ${previewFreq === freq.id ? 'active' : ''}`}
                      onClick={() => setPreviewFreq(freq.id)}
                    >
                      {freq.label}
                    </button>
                  ))}
                </div>

                <label className="checkbox-row" style={{ fontSize: 12.5, color: 'var(--ink-secondary)' }}>
                  <input
                    type="checkbox"
                    checked={includeHoliday}
                    onChange={(e) => setIncludeHoliday(e.target.checked)}
                  />
                  1 holiday day (1.5x)
                </label>
              </div>

              <div className="table-wrap">
                <table className="data-table mkt-preview-table">
                  <thead>
                    <tr>
                      <th>Employee</th>
                      <th className="text-right">Base</th>
                      <th className="text-right">Holiday</th>
                      <th className="text-right">Net Pay</th>
                    </tr>
                  </thead>
                  <tbody>
                    {previewRows.map((row) => (
                      <tr key={row.name}>
                        <td>
                          <div className="cell-title">{row.name}</div>
                          <div className="cell-sub">{row.role}</div>
                        </td>
                        <td className="text-right tabular">{formatCurrency(row.base)}</td>
                        <td className="text-right tabular" style={{ color: row.holidayPay > 0 ? 'var(--accent)' : 'var(--ink-tertiary)' }}>
                          {row.holidayPay > 0 ? `+${formatCurrency(row.holidayPay)}` : '—'}
                        </td>
                        <td className="text-right tabular" style={{ fontWeight: 600 }}>
                          {formatCurrency(row.net)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="mkt-preview-foot">
                <div>
                  <span className="detail-item-label">Sample net payout</span>
                  <strong className="tabular">{formatCurrency(previewTotalNet)}</strong>
                </div>
                <button type="button" className="btn btn-primary btn-sm" onClick={() => onLaunchDemo('devon@harborcoffee.co')}>
                  Try full runner
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* Quiet Facts Strip */}
        <section className="mkt-facts">
          <div className="mkt-container mkt-facts-grid">
            <div>
              <strong>4 schedules</strong>
              <span>Weekly, bi-weekly, semi-monthly &amp; monthly</span>
            </div>
            <div>
              <strong>On-demand</strong>
              <span>Draft or process regular &amp; off-cycle runs anytime</span>
            </div>
            <div>
              <strong>4 roles</strong>
              <span>Super Admin, Admin, HR Manager &amp; Employee</span>
            </div>
            <div>
              <strong>Flat monthly</strong>
              <span>Predictable pricing from $29/mo per company</span>
            </div>
          </div>
        </section>

        {/* Features Section */}
        <section id="features" className="mkt-section">
          <div className="mkt-container">
            <div className="mkt-section-head">
              <h2>Everything a small team needs to run payroll cleanly</h2>
              <p>
                Designed for founders and lean HR teams who outgrew spreadsheets and want clarity instead of configuration sprawl.
              </p>
            </div>

            <div className="mkt-features-grid">
              {FEATURES.map((feat) => {
                const Icon = feat.icon;
                return (
                  <article key={feat.title} className="mkt-feature-item">
                    <div className="mkt-feature-icon" aria-hidden="true">
                      <Icon size={18} />
                    </div>
                    <h3>{feat.title}</h3>
                    <p>{feat.desc}</p>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* Role-Based Visibility Showcase */}
        <section id="roles" className="mkt-section mkt-section-alt">
          <div className="mkt-container">
            <div className="mkt-section-head">
              <h2>Every role sees only what it needs</h2>
              <p>
                Switch between the four built-in role views below, or launch directly into any sample workspace to test permissions live.
              </p>
            </div>

            <div className="mkt-role-shell card">
              <div className="mkt-role-tabs" role="tablist" aria-label="Role access preview">
                {ROLE_PREVIEWS.map((role) => (
                  <button
                    key={role.id}
                    type="button"
                    role="tab"
                    aria-selected={activeRoleId === role.id}
                    className={`mkt-role-tab ${activeRoleId === role.id ? 'active' : ''}`}
                    onClick={() => setActiveRoleId(role.id)}
                  >
                    {ROLE_LABELS[role.id]}
                  </button>
                ))}
              </div>

              <div className="mkt-role-body">
                <div className="mkt-role-info">
                  <span className="badge badge-accent">{activeRole.company}</span>
                  <h3>{ROLE_LABELS[activeRole.id]}</h3>
                  <p>{activeRole.tagline}</p>
                  <div className="mkt-role-creds">
                    Sample login: <span className="mono">{activeRole.email} / demo123</span>
                  </div>
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => onLaunchDemo(activeRole.email)}
                  >
                    Launch {ROLE_LABELS[activeRole.id]} demo
                    <IconArrowRight size={15} />
                  </button>
                </div>

                <ul className="mkt-role-modules">
                  {activeRole.modules.map((mod) => {
                    const isHidden = mod.toLowerCase().includes('hidden') || mod.toLowerCase().includes('no access');
                    return (
                      <li key={mod} className={isHidden ? 'restricted' : ''}>
                        {isHidden ? <IconX size={14} /> : <IconCheck size={14} />}
                        <span>{mod}</span>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* How It Works */}
        <section id="how-it-works" className="mkt-section">
          <div className="mkt-container">
            <div className="mkt-section-head">
              <h2>From spreadsheets to paid team in three steps</h2>
            </div>

            <div className="mkt-steps-grid">
              <div className="mkt-step">
                <span className="mkt-step-num mono">01</span>
                <h3>Set up your workspace</h3>
                <p>Register your company on a monthly plan, pick your default payment frequency, and configure holiday pay and tax defaults.</p>
              </div>
              <div className="mkt-step">
                <span className="mkt-step-num mono">02</span>
                <h3>Add employees &amp; roles</h3>
                <p>Record designations, salary or hourly rates, holiday allowances, and bank details—then invite HR or employees with scoped permissions.</p>
              </div>
              <div className="mkt-step">
                <span className="mkt-step-num mono">03</span>
                <h3>Run payroll anytime</h3>
                <p>Generate regular or off-cycle pay runs on demand, review net pay calculations, export CSV registers, and publish printable payslips.</p>
              </div>
            </div>
          </div>
        </section>

        {/* Pricing Section (Single source of truth from seedData PLANS) */}
        <section id="pricing" className="mkt-section mkt-section-alt">
          <div className="mkt-container">
            <div className="mkt-section-head">
              <h2>Straightforward monthly pricing</h2>
              <p>
                One flat monthly fee per company workspace. Upgrade or downgrade anytime as your team grows.
              </p>
            </div>

            <div className="plans-grid">
              {PLANS.map((plan) => {
                const featured = plan.id === 'growth';
                return (
                  <div key={plan.id} className={`plan-card mkt-plan-card ${featured ? 'current' : ''}`}>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                        <h3>{plan.name}</h3>
                        {featured && <span className="badge badge-accent">Most popular</span>}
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
                      className={`btn ${featured ? 'btn-primary' : 'btn-secondary'} btn-block`}
                      onClick={() => onOpenSignup(plan.id)}
                    >
                      Start with {plan.name}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Sample Testimonials */}
        <section id="testimonials" className="mkt-section">
          <div className="mkt-container">
            <div className="mkt-section-head">
              <h2>Built for teams that still know everyone by name</h2>
              <p>Sample customer stories illustrating how small businesses use Paylite day to day.</p>
            </div>

            <div className="mkt-testimonials-grid">
              {TESTIMONIALS.map((item) => (
                <figure key={item.author} className="mkt-quote-card">
                  <blockquote>&ldquo;{item.quote}&rdquo;</blockquote>
                  <figcaption>
                    <strong>{item.author}</strong>
                    <span>{item.title}</span>
                    <span className="mkt-quote-detail">{item.detail}</span>
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>

        {/* Bottom CTA */}
        <section className="mkt-cta-section">
          <div className="mkt-container mkt-cta-card">
            <div>
              <h2>Ready to retire the payroll spreadsheet?</h2>
              <p>Spin up your own company workspace or tour Paylite right now with pre-loaded sample data.</p>
            </div>
            <div className="mkt-cta-actions">
              <button type="button" className="btn btn-primary mkt-btn-lg" onClick={() => onOpenSignup('starter')}>
                Create workspace
              </button>
              <button type="button" className="btn btn-secondary mkt-btn-lg" onClick={onOpenLogin}>
                View sample accounts
              </button>
            </div>
          </div>
        </section>
      </main>

      <footer className="mkt-footer">
        <div className="mkt-container mkt-footer-inner">
          <div>
            <div className="brand-mark-row">
              <BrandMark size={24} />
              <span className="brand-name" style={{ fontSize: 15 }}>Paylite</span>
            </div>
            <p className="cell-sub" style={{ marginTop: 8, maxWidth: 280 }}>
              Lightweight multi-tenant payroll &amp; HRMS for small companies.
            </p>
          </div>

          <div className="mkt-footer-cols">
            <div>
              <div className="detail-item-label">Product</div>
              <button type="button" onClick={() => scrollTo('features')}>Features</button>
              <button type="button" onClick={() => scrollTo('roles')}>Role views</button>
              <button type="button" onClick={() => scrollTo('pricing')}>Pricing</button>
              <button type="button" onClick={() => scrollTo('testimonials')}>Testimonials</button>
            </div>
            <div>
              <div className="detail-item-label">Workspace</div>
              <button type="button" onClick={onOpenLogin}>Sign in</button>
              <button type="button" onClick={() => onOpenSignup('starter')}>Create workspace</button>
              <button type="button" onClick={() => onLaunchDemo('maya@paylite.app')}>Super Admin demo</button>
              <button type="button" onClick={() => onLaunchDemo('sam@harborcoffee.co')}>Employee demo</button>
            </div>
          </div>
        </div>
        <div className="mkt-container mkt-footer-bottom">
          <span>© 2026 Paylite. Sample testimonials and demo workspaces are illustrative.</span>
        </div>
      </footer>
    </div>
  );
}
