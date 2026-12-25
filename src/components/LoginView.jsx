import React, { useState } from 'react';
import { PLANS, ROLE_LABELS } from '../data/seedData';
import { BrandMark, IconArrowRight } from './Icons';

const DEMO_HIGHLIGHTS = [
  { email: 'maya@paylite.app', role: 'SUPER_ADMIN', badge: 'badge-info', desc: 'Manage all tenants, MRR subscriptions, and platform audit log' },
  { email: 'elena@harborcoffee.co', role: 'COMPANY_ADMIN', badge: 'badge-accent', desc: 'Harbor Coffee Roasters · Full access, billing & team roles' },
  { email: 'devon@harborcoffee.co', role: 'HR_MANAGER', badge: 'badge-success', desc: 'Harbor Coffee Roasters · Employees, payroll runs & leave' },
  { email: 'sam@harborcoffee.co', role: 'EMPLOYEE', badge: 'badge-neutral', desc: 'Harbor Coffee Roasters · Self-service payslips & holiday requests' },
  { email: 'tessa@harborcoffee.co', role: 'EMPLOYEE', badge: 'badge-warning', desc: 'Harbor Coffee Roasters · 0 paid leaves left (tests leave guard)' },
  { email: 'omar@kitecompass.design', role: 'COMPANY_ADMIN', badge: 'badge-accent', desc: 'Kite & Compass Studio · Starter plan · Monthly payroll' },
  { email: 'priya@verbenabakery.co', role: 'HR_MANAGER', badge: 'badge-success', desc: 'Verbena Bakery Co. · Scale plan · Weekly payroll' },
];

export function LoginView({
  users,
  initialMode = 'login',
  initialPlanId = 'starter',
  onBackToHome,
  onLogin,
  onRegisterTenant,
}) {
  const [mode, setMode] = useState(initialMode);
  const [email, setEmail] = useState('elena@harborcoffee.co');
  const [password, setPassword] = useState('demo123');
  const [error, setError] = useState('');

  // Signup fields for new tenant company
  const [companyName, setCompanyName] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [signupEmail, setSignupEmail] = useState('');
  const [signupPassword, setSignupPassword] = useState('');
  const [frequency, setFrequency] = useState('biweekly');
  const [planId, setPlanId] = useState(initialPlanId);

  function handleLoginSubmit(e) {
    e.preventDefault();
    setError('');
    const result = onLogin(email.trim(), password);
    if (!result.ok) setError(result.error);
  }

  function handleSignupSubmit(e) {
    e.preventDefault();
    setError('');
    if (!companyName.trim() || !ownerName.trim() || !signupEmail.trim() || signupPassword.length < 4) {
      setError('Please complete all fields (password at least 4 characters).');
      return;
    }
    const result = onRegisterTenant({
      companyName: companyName.trim(),
      ownerName: ownerName.trim(),
      email: signupEmail.trim(),
      password: signupPassword,
      frequency,
      planId,
    });
    if (!result.ok) setError(result.error);
  }

  function handleQuickDemo(targetEmail) {
    setError('');
    setEmail(targetEmail);
    setPassword('demo123');
    onLogin(targetEmail, 'demo123');
  }

  return (
    <main className="auth-page">
      <section className="auth-form-side">
        <div className="auth-card">
          {onBackToHome && (
            <button type="button" className="auth-back-link" onClick={onBackToHome}>
              ← Back to Paylite home
            </button>
          )}
          <div className="brand-mark-row">
            <BrandMark size={30} />
            <span className="brand-name">Paylite</span>
          </div>

          {mode === 'login' ? (
            <>
              <h1>Payroll without the spreadsheets</h1>
              <p className="auth-lead">
                Sign in to your company workspace to manage employees, holiday pay, and on-demand payroll runs.
              </p>

              <form className="auth-form" onSubmit={handleLoginSubmit}>
                <div className="field">
                  <label htmlFor="login-email">Work email</label>
                  <input
                    id="login-email"
                    className="input"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@company.com"
                    required
                  />
                </div>

                <div className="field">
                  <label htmlFor="login-password">Password</label>
                  <input
                    id="login-password"
                    className="input"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter password"
                    required
                  />
                </div>

                {error && <div className="field-error" role="alert">{error}</div>}

                <button id="login-submit" type="submit" className="btn btn-primary btn-block" style={{ marginTop: 4, padding: '10px 14px' }}>
                  Sign in to workspace
                </button>
              </form>

              <div className="auth-toggle">
                New small business?{' '}
                <button type="button" onClick={() => { setError(''); setMode('signup'); }}>
                  Create a company workspace
                </button>
              </div>
            </>
          ) : (
            <>
              <h1>Start your company workspace</h1>
              <p className="auth-lead">
                Set up a dedicated multi-tenant workspace with monthly billing and run payroll whenever you need.
              </p>

              <form className="auth-form" onSubmit={handleSignupSubmit}>
                <div className="field">
                  <label htmlFor="signup-company">Company name</label>
                  <input
                    id="signup-company"
                    className="input"
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    placeholder="Oak & Pine Florists"
                    required
                  />
                </div>

                <div className="form-grid">
                  <div className="field">
                    <label htmlFor="signup-owner">Your full name</label>
                    <input
                      id="signup-owner"
                      className="input"
                      value={ownerName}
                      onChange={(e) => setOwnerName(e.target.value)}
                      placeholder="Jordan Taylor"
                      required
                    />
                  </div>
                  <div className="field">
                    <label htmlFor="signup-freq">Pay frequency</label>
                    <select
                      id="signup-freq"
                      className="select"
                      value={frequency}
                      onChange={(e) => setFrequency(e.target.value)}
                    >
                      <option value="weekly">Weekly</option>
                      <option value="biweekly">Bi-weekly</option>
                      <option value="semimonthly">Semi-monthly</option>
                      <option value="monthly">Monthly</option>
                    </select>
                  </div>
                </div>

                <div className="form-grid">
                  <div className="field">
                    <label htmlFor="signup-email">Work email</label>
                    <input
                      id="signup-email"
                      className="input"
                      type="email"
                      value={signupEmail}
                      onChange={(e) => setSignupEmail(e.target.value)}
                      placeholder="you@company.com"
                      required
                    />
                  </div>
                  <div className="field">
                    <label htmlFor="signup-password">Password</label>
                    <input
                      id="signup-password"
                      className="input"
                      type="password"
                      value={signupPassword}
                      onChange={(e) => setSignupPassword(e.target.value)}
                      placeholder="Min 4 characters"
                      required
                    />
                  </div>
                </div>

                <div className="field">
                  <label>Monthly subscription plan</label>
                  <div className="auth-plan-picker">
                    {PLANS.map((plan) => (
                      <button
                        type="button"
                        key={plan.id}
                        className={`plan-option ${planId === plan.id ? 'selected' : ''}`}
                        onClick={() => setPlanId(plan.id)}
                      >
                        <strong>{plan.name}</strong>
                        <span>${plan.priceMonthly}/mo · {plan.maxEmployees} staff</span>
                      </button>
                    ))}
                  </div>
                </div>

                {error && <div className="field-error" role="alert">{error}</div>}

                <button type="submit" className="btn btn-primary btn-block" style={{ marginTop: 4, padding: '10px 14px' }}>
                  Create workspace &amp; continue
                </button>
              </form>

              <div className="auth-toggle">
                Already have an account?{' '}
                <button type="button" onClick={() => { setError(''); setMode('login'); }}>
                  Sign in
                </button>
              </div>
            </>
          )}
        </div>
      </section>

      <section className="auth-demo-side">
        <div className="auth-demo-intro">
          <h2>Explore sample role accounts</h2>
          <p>
            Select any account below to launch directly into that role&apos;s workspace. Each role only sees the menus and data it needs. Password for all sample accounts is <span className="mono">demo123</span>.
          </p>
        </div>

        <div className="demo-accounts-list">
          {DEMO_HIGHLIGHTS.map((item) => {
            const matched = users.find((u) => u.email === item.email);
            if (!matched) return null;
            return (
              <button
                key={item.email}
                type="button"
                className="demo-account-btn"
                onClick={() => handleQuickDemo(item.email)}
              >
                <div className="demo-account-meta">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <span className="demo-account-name">{matched.name}</span>
                    <span className={`badge ${item.badge}`}>{ROLE_LABELS[item.role]}</span>
                  </div>
                  <div className="demo-account-desc">{item.desc}</div>
                  <div className="demo-account-creds mono">{item.email} / demo123</div>
                </div>
                <IconArrowRight size={16} />
              </button>
            );
          })}
        </div>
      </section>
    </main>
  );
}
