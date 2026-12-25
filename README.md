# Paylite — Lightweight Multi-Tenant Payroll & HRMS SaaS

Paylite is a minimalistic, multi-tenant payroll and HRMS web application built for small companies that still run payroll manually. It pairs a flat monthly SaaS subscription model with on-demand payroll generation, flexible payment frequencies, holiday pay rules, and strict role-based visibility.

## Features

- **Marketing Site & Unified App**: Public landing page describing features, interactive payroll preview, role showcase, synced monthly pricing, and sample testimonials—wired directly to sign-in (`#/login`), plan-specific signup (`#/signup?plan=growth`), and one-click sample demos in the same repository.
- **Multi-Tenant SaaS Workspaces**: Independent companies with strict `tenantId` data isolation, tenant onboarding signup, and a Platform Super Admin console to manage MRR, suspend/activate companies, and preview tenant workspaces.
- **Monthly Subscription Model**: Flat monthly plans (**Starter** `$29/mo`, **Growth** `$69/mo`, **Scale** `$129/mo`) with active seat limits, instant plan upgrades/downgrades, and invoice history.
- **Employee Records**: Full CRUD for designations, departments, employment type, salary/hourly compensation, custom pay frequency overrides, annual holiday allowances, holiday & overtime multipliers, masked banking & tax details, and emergency contacts.
- **On-Demand Payroll Generation**: HR or Admin can run regular or off-cycle payroll anytime, adjust base pay, holiday days, overtime hours, bonuses, and tax %, save drafts, finalize & approve runs, export CSV registers, and print/save PDF payslips.
- **Payment Frequencies**: Configurable company defaults (**Weekly**, **Bi-weekly**, **Semi-monthly**, **Monthly**) plus per-employee overrides and **Off-cycle** runs.
- **Strict Role-Based Access Control (RBAC)**:
  - **Super Admin**: Platform Overview, Tenants, Plans & Billing, Audit Log.
  - **Company Admin**: Full company workspace including Settings, Subscription & Billing, and Team Access.
  - **HR Manager**: Overview, Employees, Payroll Runs, Holiday & Leave, and read-only Pay Schedule (no billing/access controls).
  - **Employee**: Self-service portal showing only their own Overview, Payslips, Holiday balance & requests, and Profile.

## Sample Accounts (Password: `demo123`)

| Name | Email | Role | Tenant Workspace |
| --- | --- | --- | --- |
| Maya Chen | `maya@paylite.app` | Super Admin | Paylite Platform |
| Elena Rostova | `elena@harborcoffee.co` | Company Admin | Harbor Coffee Roasters (`Bi-weekly`, Growth) |
| Devon Brooks | `devon@harborcoffee.co` | HR Manager | Harbor Coffee Roasters (`Bi-weekly`, Growth) |
| Sam Patel | `sam@harborcoffee.co` | Employee | Harbor Coffee Roasters (`Head Roaster`) |
| Omar Farah | `omar@kitecompass.design` | Company Admin | Kite & Compass Studio (`Monthly`, Starter) |
| Priya Nair | `priya@verbenabakery.co` | HR Manager | Verbena Bakery Co. (`Weekly`, Scale) |

## Running Locally

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
```

Explore the interactive runtime and deployment diagrams at `/flow.html` (for example, `http://localhost:5173/flow.html` while running the dev server).

> Data persists in browser `localStorage` via `src/services/store.js` with tenant-scoped queries so you can swap in a REST/Postgres backend later. Use the reset icon in the sidebar footer to restore the default sample dataset anytime.
