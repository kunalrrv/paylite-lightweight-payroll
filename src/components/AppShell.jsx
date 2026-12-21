import React, { useState } from 'react';
import { ROLE_LABELS } from '../data/seedData';
import { can, getPlanById } from '../services/store';
import { getInitials } from '../utils/payrollCalc';
import {
  BrandMark,
  IconBilling,
  IconBuilding,
  IconCalendar,
  IconFileText,
  IconHome,
  IconLogOut,
  IconMenu,
  IconPayroll,
  IconRefresh,
  IconSettings,
  IconShield,
  IconUser,
  IconUsers,
} from './Icons';

export function AppShell({
  user,
  tenant,
  impersonatingTenant,
  activePage,
  onNavigate,
  onLogout,
  onExitImpersonation,
  onResetDemo,
  pendingLeaveCount = 0,
  children,
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const effectiveRole = impersonatingTenant ? 'COMPANY_ADMIN' : user.role;
  const plan = tenant ? getPlanById(tenant.planId) : null;

  const navSections = [];

  if (effectiveRole === 'SUPER_ADMIN') {
    navSections.push({
      label: 'Platform',
      items: [
        { id: 'platform-overview', label: 'Overview', icon: IconHome },
        { id: 'platform-tenants', label: 'Tenants', icon: IconBuilding },
        { id: 'platform-billing', label: 'Plans & Billing', icon: IconBilling },
        { id: 'platform-audit', label: 'Audit Log', icon: IconShield },
      ],
    });
  } else if (effectiveRole === 'EMPLOYEE') {
    navSections.push({
      label: 'Self-Service',
      items: [
        { id: 'my-overview', label: 'My Overview', icon: IconHome },
        { id: 'my-payslips', label: 'My Payslips', icon: IconFileText },
        { id: 'my-leave', label: 'Holiday & Time Off', icon: IconCalendar },
        { id: 'my-profile', label: 'My Profile', icon: IconUser },
      ],
    });
  } else {
    const core = [
      { id: 'overview', label: 'Overview', icon: IconHome },
      { id: 'employees', label: 'Employees', icon: IconUsers },
      { id: 'payroll', label: 'Payroll Runs', icon: IconPayroll },
      { id: 'leave', label: 'Holiday & Leave', icon: IconCalendar, badge: pendingLeaveCount > 0 ? pendingLeaveCount : null },
    ];
    navSections.push({ label: 'Workspace', items: core });

    const adminItems = [];
    if (can(effectiveRole, 'settings.manage') || can(effectiveRole, 'schedule.view')) {
      adminItems.push({
        id: 'settings',
        label: can(effectiveRole, 'settings.manage') ? 'Settings & Frequency' : 'Pay Schedule',
        icon: IconSettings,
      });
    }
    if (can(effectiveRole, 'billing.manage')) {
      adminItems.push({ id: 'billing', label: 'Subscription & Billing', icon: IconBilling });
    }
    if (can(effectiveRole, 'team.manage')) {
      adminItems.push({ id: 'access', label: 'Team Access', icon: IconShield });
    }
    if (adminItems.length) {
      navSections.push({ label: 'Administration', items: adminItems });
    }
  }

  function handleSelect(id) {
    onNavigate(id);
    setSidebarOpen(false);
  }

  return (
    <div className="app-shell">
      <div
        className={`sidebar-backdrop ${sidebarOpen ? 'open' : ''}`}
        onClick={() => setSidebarOpen(false)}
      />

      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`} aria-label="Primary navigation">
        <div className="sidebar-brand">
          <div className="brand-mark-row">
            <BrandMark size={26} />
            <span className="brand-name">Paylite</span>
          </div>
          {effectiveRole === 'SUPER_ADMIN' && (
            <span className="badge badge-info" style={{ fontSize: 10.5, padding: '1px 7px' }}>SaaS</span>
          )}
        </div>

        {tenant && (
          <div className="sidebar-tenant">
            <div className="sidebar-tenant-label">Company Workspace</div>
            <div className="sidebar-tenant-name" title={tenant.name}>{tenant.name}</div>
            <div className="sidebar-tenant-meta">
              <span style={{ textTransform: 'capitalize' }}>{tenant.settings.defaultFrequency}</span>
              {plan && <span>{plan.name} · ${plan.priceMonthly}/mo</span>}
            </div>
          </div>
        )}

        <nav className="sidebar-nav">
          {navSections.map((section) => (
            <div key={section.label}>
              <div className="nav-section-label">{section.label}</div>
              {section.items.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    className={`nav-item ${activePage === item.id ? 'active' : ''}`}
                    onClick={() => handleSelect(item.id)}
                  >
                    <Icon size={17} />
                    <span>{item.label}</span>
                    {item.badge && <span className="nav-count">{item.badge}</span>}
                  </button>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className="user-card">
            <div className="avatar">{getInitials(user.name)}</div>
            <div className="user-meta">
              <div className="user-name">{user.name}</div>
              <div className="user-role">{ROLE_LABELS[user.role]}</div>
            </div>
          </div>
          <div className="sidebar-footer-actions">
            <button type="button" className="btn btn-secondary btn-sm" style={{ flex: 1 }} onClick={onLogout}>
              <IconLogOut size={14} />
              Switch / Sign out
            </button>
            <button
              type="button"
              className="btn btn-ghost btn-sm btn-icon"
              onClick={onResetDemo}
              title="Reset sample data"
              aria-label="Reset sample data"
            >
              <IconRefresh size={14} />
            </button>
          </div>
        </div>
      </aside>

      <div className="main-area">
        <header className="mobile-header">
          <div className="brand-mark-row">
            <button
              type="button"
              className="btn btn-ghost btn-icon"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open menu"
            >
              <IconMenu size={20} />
            </button>
            <BrandMark size={24} />
            <span className="brand-name" style={{ fontSize: 15 }}>Paylite</span>
          </div>
          <span className="badge badge-neutral">{ROLE_LABELS[effectiveRole]}</span>
        </header>

        {impersonatingTenant && (
          <div className="impersonation-banner">
            <span>
              Viewing <strong>{impersonatingTenant.name}</strong> as Platform Super Admin (tenant preview mode).
            </span>
            <button type="button" className="btn btn-secondary btn-sm" onClick={onExitImpersonation}>
              Return to Platform Admin
            </button>
          </div>
        )}

        <main className="page-content">{children}</main>
      </div>
    </div>
  );
}
