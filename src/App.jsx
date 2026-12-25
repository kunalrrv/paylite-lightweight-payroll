import React, { useEffect, useMemo, useState } from 'react';
import { AppShell } from './components/AppShell';
import { LoginView } from './components/LoginView';
import { ToastStack } from './components/Toast';
import { MarketingView } from './views/MarketingView';
import { OverviewView } from './views/OverviewView';
import { EmployeesView } from './views/EmployeesView';
import { PayrollView } from './views/PayrollView';
import { LeaveView } from './views/LeaveView';
import { SettingsView, TeamAccessView } from './views/SettingsView';
import { BillingView } from './views/BillingView';
import { EmployeePortalView } from './views/EmployeePortalView';
import { SuperAdminView } from './views/SuperAdminView';
import {
  can,
  getPlanById,
  loadState,
  makeId,
  nowTimestamp,
  resetState,
  saveState,
} from './services/store';
import {
  CURRENT_LEAVE_YEAR,
  getEmployeeYearBalance,
  getLeaveYear,
} from './utils/leaveUtils';

function defaultPageForRole(role) {
  if (role === 'SUPER_ADMIN') return 'platform-overview';
  if (role === 'EMPLOYEE') return 'my-overview';
  return 'overview';
}

function parseHashRoute() {
  const hash = window.location.hash || '';
  if (hash.startsWith('#/signup')) {
    const query = hash.split('?')[1] || '';
    const params = new URLSearchParams(query);
    const plan = params.get('plan');
    const validPlan = ['starter', 'growth', 'scale'].includes(plan) ? plan : 'starter';
    return { view: 'signup', planId: validPlan };
  }
  if (hash.startsWith('#/login')) {
    return { view: 'login', planId: 'starter' };
  }
  return { view: 'landing', planId: 'starter' };
}

export function App() {
  const [state, setState] = useState(() => loadState());
  const [currentUserId, setCurrentUserId] = useState(null);
  const [impersonatedTenantId, setImpersonatedTenantId] = useState(null);
  const [activePage, setActivePage] = useState('overview');
  const [autoOpenPayroll, setAutoOpenPayroll] = useState(false);
  const [toasts, setToasts] = useState([]);
  const [authRoute, setAuthRoute] = useState(() => parseHashRoute());

  useEffect(() => {
    const onHashChange = () => setAuthRoute(parseHashRoute());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    saveState(state);
  }, [state]);

  function navigatePublic(view, planId = 'starter') {
    const nextHash = view === 'signup' ? `#/signup?plan=${planId}` : view === 'login' ? '#/login' : '#/';
    if (window.location.hash !== nextHash) {
      window.location.hash = nextHash;
    }
    setAuthRoute({ view, planId });
    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  function pushToast(message, tone = 'success') {
    const id = makeId('toast');
    setToasts((prev) => [...prev, { id, message, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3200);
  }

  function addAudit(prev, tenantId, actor, action) {
    return [
      { id: makeId('aud'), tenantId, actor, action, timestamp: nowTimestamp() },
      ...prev.auditLog,
    ].slice(0, 60);
  }

  const currentUser = useMemo(
    () => state.users.find((u) => u.id === currentUserId) || null,
    [state.users, currentUserId]
  );

  const activeTenantId = impersonatedTenantId || currentUser?.tenantId || null;
  const activeTenant = useMemo(
    () => state.tenants.find((t) => t.id === activeTenantId) || null,
    [state.tenants, activeTenantId]
  );
  const impersonatingTenant = impersonatedTenantId ? activeTenant : null;
  const effectiveRole = impersonatedTenantId ? 'COMPANY_ADMIN' : currentUser?.role;

  // Strict tenant-scoped slices
  const tenantEmployees = useMemo(
    () => (activeTenantId ? state.employees.filter((e) => e.tenantId === activeTenantId) : []),
    [state.employees, activeTenantId]
  );
  const tenantRuns = useMemo(
    () =>
      activeTenantId
        ? [...state.payrollRuns]
            .filter((r) => r.tenantId === activeTenantId)
            .sort((a, b) => b.payDate.localeCompare(a.payDate))
        : [],
    [state.payrollRuns, activeTenantId]
  );
  const tenantLeaves = useMemo(
    () => (activeTenantId ? state.leaveRequests.filter((l) => l.tenantId === activeTenantId) : []),
    [state.leaveRequests, activeTenantId]
  );
  const tenantInvoices = useMemo(
    () => (activeTenantId ? state.invoices.filter((i) => i.tenantId === activeTenantId) : []),
    [state.invoices, activeTenantId]
  );
  const tenantUsers = useMemo(
    () => (activeTenantId ? state.users.filter((u) => u.tenantId === activeTenantId) : []),
    [state.users, activeTenantId]
  );
  const currentEmployee = useMemo(
    () =>
      currentUser?.employeeId
        ? tenantEmployees.find((e) => e.id === currentUser.employeeId) || null
        : null,
    [currentUser, tenantEmployees]
  );

  // Auth handlers
  function handleLogin(email, password) {
    const matched = state.users.find(
      (u) => u.email.toLowerCase() === email.toLowerCase() && u.password === password
    );
    if (!matched) {
      return { ok: false, error: 'Invalid email or password. Try a sample account (password: demo123).' };
    }
    if (matched.tenantId) {
      const tenant = state.tenants.find((t) => t.id === matched.tenantId);
      if (tenant?.subscriptionStatus === 'Suspended') {
        return { ok: false, error: 'This workspace is suspended. Contact platform support.' };
      }
    }
    setCurrentUserId(matched.id);
    setImpersonatedTenantId(null);
    setActivePage(defaultPageForRole(matched.role));
    return { ok: true };
  }

  function provisionTenant({ companyName, ownerName, email, password, frequency, planId, industry = 'Small Business' }, autoSignIn = false) {
    if (state.users.some((u) => u.email.toLowerCase() === email.toLowerCase())) {
      return { ok: false, error: 'An account with that email already exists.' };
    }
    const tenantId = makeId('t');
    const plan = getPlanById(planId);
    const empId = makeId('emp');
    const userId = makeId('u');
    const codePrefix = companyName.replace(/[^A-Za-z]/g, '').slice(0, 3).toUpperCase() || 'EMP';

    const newTenant = {
      id: tenantId,
      name: companyName,
      industry,
      location: 'United States',
      contactEmail: email,
      taxId: 'EIN Pending',
      currency: 'USD',
      planId: plan.id,
      subscriptionStatus: 'Active',
      nextBillingDate: '2027-01-21',
      createdAt: '2026-12-21',
      settings: {
        defaultFrequency: frequency || 'biweekly',
        payDayLabel: 'On-demand schedule',
        defaultTaxRate: 18,
        overtimeMultiplier: 1.5,
        holidayMultiplier: 1.5,
        defaultHolidayDays: 18,
      },
    };

    const newOwnerEmp = {
      id: empId,
      tenantId,
      code: `${codePrefix}-001`,
      fullName: ownerName,
      email,
      phone: '',
      designation: 'Owner',
      department: 'Leadership',
      employmentType: 'Full-time',
      status: 'Active',
      joiningDate: '2026-12-21',
      payType: 'salary',
      basePay: 80000,
      payFrequencyOverride: '',
      taxRate: 18,
      taxId: '•••-••-0001',
      holidayAllowance: 18,
      holidayUsed: 0,
      holidayPayMultiplier: 1.0,
      overtimeMultiplier: 1.0,
      bankName: '',
      bankLast4: '0000',
      routingCode: '',
      emergencyContact: '',
    };

    const newUser = {
      id: userId,
      tenantId,
      employeeId: empId,
      name: ownerName,
      email,
      password,
      role: 'COMPANY_ADMIN',
      title: 'Owner',
    };

    const newInvoice = {
      id: makeId('inv'),
      tenantId,
      number: `INV-2026-${Math.floor(1000 + Math.random() * 8999)}`,
      planName: plan.name,
      amount: plan.priceMonthly,
      status: 'Paid',
      date: '2026-12-21',
      period: 'Dec 2026',
    };

    setState((prev) => ({
      ...prev,
      tenants: [...prev.tenants, newTenant],
      employees: [...prev.employees, newOwnerEmp],
      users: [...prev.users, newUser],
      invoices: [newInvoice, ...prev.invoices],
      auditLog: addAudit(prev, tenantId, ownerName, `Created workspace "${companyName}" on ${plan.name} plan`),
    }));

    if (autoSignIn) {
      setCurrentUserId(userId);
      setImpersonatedTenantId(null);
      setActivePage('overview');
    }
    pushToast(`Workspace "${companyName}" created on ${plan.name} ($${plan.priceMonthly}/mo).`);
    return { ok: true };
  }

  function handleLogout() {
    setCurrentUserId(null);
    setImpersonatedTenantId(null);
    navigatePublic('login');
  }

  function handleResetDemo() {
    const fresh = resetState();
    setState(fresh);
    setCurrentUserId(null);
    setImpersonatedTenantId(null);
    navigatePublic('landing');
    pushToast('Sample data restored to defaults.', 'success');
  }

  // Tenant Mutations
  function handleSaveEmployee(editingId, data) {
    if (!activeTenant) return;
    setState((prev) => {
      if (editingId) {
        return {
          ...prev,
          employees: prev.employees.map((emp) =>
            emp.id === editingId && emp.tenantId === activeTenant.id ? { ...emp, ...data } : emp
          ),
          auditLog: addAudit(prev, activeTenant.id, currentUser.name, `Updated employee ${data.fullName}`),
        };
      }
      const count = prev.employees.filter((e) => e.tenantId === activeTenant.id).length + 1;
      const prefix = activeTenant.name.replace(/[^A-Za-z]/g, '').slice(0, 3).toUpperCase() || 'EMP';
      const newEmp = {
        id: makeId('emp'),
        tenantId: activeTenant.id,
        code: `${prefix}-${String(count).padStart(3, '0')}`,
        ...data,
      };
      return {
        ...prev,
        employees: [...prev.employees, newEmp],
        auditLog: addAudit(prev, activeTenant.id, currentUser.name, `Added employee ${data.fullName} (${data.designation})`),
      };
    });
    pushToast(editingId ? `Updated ${data.fullName}.` : `Added ${data.fullName} to directory.`);
  }

  function handleDeactivateEmployee(employeeId) {
    setState((prev) => ({
      ...prev,
      employees: prev.employees.map((emp) =>
        emp.id === employeeId && emp.tenantId === activeTenant.id ? { ...emp, status: 'Inactive' } : emp
      ),
      auditLog: addAudit(prev, activeTenant.id, currentUser.name, 'Deactivated employee record'),
    }));
    pushToast('Employee marked inactive.', 'success');
  }

  function handleSavePayrollRun(runPayload) {
    if (!activeTenant) return;
    setState((prev) => {
      let nextRuns;
      let code;
      if (runPayload.id) {
        const existing = prev.payrollRuns.find((r) => r.id === runPayload.id);
        code = existing?.code || `PR-2026-${prev.payrollRuns.length + 1}`;
        nextRuns = prev.payrollRuns.map((r) =>
          r.id === runPayload.id ? { ...r, ...runPayload, code } : r
        );
      } else {
        const tenantCount = prev.payrollRuns.filter((r) => r.tenantId === activeTenant.id).length + 1;
        code = `PR-2026-${String(tenantCount).padStart(2, '0')}`;
        nextRuns = [
          {
            ...runPayload,
            id: makeId('run'),
            tenantId: activeTenant.id,
            code,
            createdBy: currentUser.name,
          },
          ...prev.payrollRuns,
        ];
      }

      // If marked Paid, increment used holiday days for anyone with holidayDays > 0
      const updatedEmployees =
        runPayload.status === 'Paid'
          ? prev.employees.map((emp) => {
              const line = runPayload.items.find((i) => i.employeeId === emp.id);
              if (line && line.holidayDays > 0) {
                return {
                  ...emp,
                  holidayUsed: Math.min(emp.holidayAllowance, (emp.holidayUsed || 0) + Number(line.holidayDays)),
                };
              }
              return emp;
            })
          : prev.employees;

      return {
        ...prev,
        payrollRuns: nextRuns,
        employees: updatedEmployees,
        auditLog: addAudit(
          prev,
          activeTenant.id,
          currentUser.name,
          `${runPayload.status === 'Paid' ? 'Processed' : 'Saved draft'} payroll ${code} (${runPayload.summary.employeeCount} staff)`
        ),
      };
    });
    pushToast(runPayload.status === 'Paid' ? 'Payroll approved and payslips generated.' : 'Payroll draft saved.');
  }

  function handleMarkRunPaid(runId) {
    setState((prev) => {
      const target = prev.payrollRuns.find((r) => r.id === runId);
      if (!target) return prev;
      return {
        ...prev,
        payrollRuns: prev.payrollRuns.map((r) => (r.id === runId ? { ...r, status: 'Paid' } : r)),
        auditLog: addAudit(prev, target.tenantId, currentUser.name, `Approved and paid payroll ${target.code}`),
      };
    });
    pushToast('Payroll run marked as Paid. Payslips are now available to employees.');
  }

  function handleDeleteDraft(runId) {
    setState((prev) => ({
      ...prev,
      payrollRuns: prev.payrollRuns.filter((r) => r.id !== runId),
    }));
    pushToast('Draft payroll run deleted.');
  }

  function handleApproveLeave(leaveId) {
    setState((prev) => {
      const req = prev.leaveRequests.find((l) => l.id === leaveId);
      if (!req) return prev;
      const nextRequests = prev.leaveRequests.map((l) =>
        l.id === leaveId ? { ...l, status: 'Approved' } : l
      );
      const employees = prev.employees.map((emp) => {
        if (emp.id !== req.employeeId || !req.paid) return emp;
        const currSummary = getEmployeeYearBalance(emp, nextRequests, CURRENT_LEAVE_YEAR);
        return { ...emp, holidayUsed: currSummary.usedDays };
      });
      return {
        ...prev,
        leaveRequests: nextRequests,
        employees,
        auditLog: addAudit(prev, req.tenantId, currentUser.name, `Approved ${req.days}-day ${req.type} for ${req.employeeName}`),
      };
    });
    pushToast('Request approved and balance updated.');
  }

  function handleRejectLeave(leaveId) {
    setState((prev) => ({
      ...prev,
      leaveRequests: prev.leaveRequests.map((l) => (l.id === leaveId ? { ...l, status: 'Declined' } : l)),
    }));
    pushToast('Request declined.');
  }

  function handleSubmitLeave(payload) {
    if (!activeTenant) return { ok: false, error: 'No active workspace.' };
    if (effectiveRole === 'EMPLOYEE' && payload.paid) {
      const emp = state.employees.find((e) => e.id === payload.employeeId && e.tenantId === activeTenant.id);
      const targetYear = getLeaveYear(payload.startDate, CURRENT_LEAVE_YEAR);
      const summary = getEmployeeYearBalance(emp, tenantLeaves, targetYear);
      if (summary.availableToApply <= 0) {
        const msg = `You have 0 paid leave days available for ${targetYear}. You cannot submit a paid leave request.`;
        pushToast(msg, 'danger');
        return { ok: false, error: msg };
      }
      if (payload.days > summary.availableToApply) {
        const msg = `Requested ${payload.days} day(s) exceeds your available balance of ${summary.availableToApply} day(s) for ${targetYear}.`;
        pushToast(msg, 'danger');
        return { ok: false, error: msg };
      }
    }
    setState((prev) => ({
      ...prev,
      leaveRequests: [
        {
          id: makeId('lv'),
          tenantId: activeTenant.id,
          ...payload,
          status: 'Pending',
          createdAt: '2026-12-25',
        },
        ...prev.leaveRequests,
      ],
      auditLog: addAudit(prev, activeTenant.id, currentUser.name, `Submitted ${payload.days}-day ${payload.type} request for ${payload.employeeName}`),
    }));
    pushToast('Holiday / leave request submitted.');
    return { ok: true };
  }

  function handleSetCarryForward(employeeId, targetYear, days, note = '') {
    if (!activeTenant || !can(effectiveRole, 'leave.approve')) return;
    const emp = state.employees.find((e) => e.id === employeeId && e.tenantId === activeTenant.id);
    if (!emp) return;
    const prevSummary = getEmployeeYearBalance(emp, tenantLeaves, targetYear - 1);
    const clampedDays = Math.max(0, Math.min(prevSummary.remainingDays, Number(days) || 0));
    setState((prev) => ({
      ...prev,
      employees: prev.employees.map((item) =>
        item.id === employeeId && item.tenantId === activeTenant.id
          ? {
              ...item,
              carryForwardByYear: {
                ...(item.carryForwardByYear || {}),
                [targetYear]: clampedDays,
              },
            }
          : item
      ),
      auditLog: addAudit(
        prev,
        activeTenant.id,
        currentUser.name,
        `Set ${clampedDays} carry-forward day(s) into ${targetYear} for ${emp.fullName}${note ? ` (${note})` : ''}`
      ),
    }));
    pushToast(`Carry forward updated: ${clampedDays} day(s) added to ${targetYear} for ${emp.fullName}.`);
  }

  function handleSaveSettings(patch) {
    if (!activeTenant) return;
    setState((prev) => ({
      ...prev,
      tenants: prev.tenants.map((t) =>
        t.id === activeTenant.id
          ? { ...t, ...patch, settings: { ...t.settings, ...patch.settings } }
          : t
      ),
      auditLog: addAudit(prev, activeTenant.id, currentUser.name, 'Updated company settings & payment frequency'),
    }));
    pushToast('Company settings saved.');
  }

  function handleChangePlan(planId) {
    if (!activeTenant) return;
    const plan = getPlanById(planId);
    const inv = {
      id: makeId('inv'),
      tenantId: activeTenant.id,
      number: `INV-2026-${Math.floor(1000 + Math.random() * 8999)}`,
      planName: plan.name,
      amount: plan.priceMonthly,
      status: 'Paid',
      date: '2026-12-21',
      period: 'Plan change',
    };
    setState((prev) => ({
      ...prev,
      tenants: prev.tenants.map((t) => (t.id === activeTenant.id ? { ...t, planId } : t)),
      invoices: [inv, ...prev.invoices],
      auditLog: addAudit(prev, activeTenant.id, currentUser.name, `Switched monthly plan to ${plan.name} ($${plan.priceMonthly}/mo)`),
    }));
    pushToast(`Subscription updated to ${plan.name} ($${plan.priceMonthly}/mo).`);
  }

  function handleInviteUser(payload) {
    if (!activeTenant || !can(effectiveRole, 'team.manage')) return false;
    if (payload.role === 'EMPLOYEE' && !tenantEmployees.some((emp) => emp.id === payload.employeeId)) {
      pushToast('Select an employee profile from this workspace before inviting an Employee.', 'danger');
      return false;
    }
    if (state.users.some((u) => u.email.toLowerCase() === payload.email.toLowerCase())) {
      pushToast('A user with that email already exists.', 'danger');
      return false;
    }
    setState((prev) => ({
      ...prev,
      users: [
        ...prev.users,
        {
          id: makeId('u'),
          tenantId: activeTenant.id,
          password: 'demo123',
          ...payload,
        },
      ],
      auditLog: addAudit(prev, activeTenant.id, currentUser.name, `Granted ${payload.role} access to ${payload.email}`),
    }));
    pushToast(`Invited ${payload.name} (password: demo123).`);
    return true;
  }

  function handleChangeUserRole(userId, newRole) {
    if (!activeTenant || !can(effectiveRole, 'team.manage')) return;
    const user = tenantUsers.find((u) => u.id === userId);
    if (!user) return;
    if (newRole === 'EMPLOYEE' && !tenantEmployees.some((emp) => emp.id === user.employeeId)) {
      pushToast('This account needs a linked employee profile in this workspace before it can switch to Employee.', 'danger');
      return;
    }
    setState((prev) => ({
      ...prev,
      users: prev.users.map((u) =>
        u.id === userId && u.tenantId === activeTenant.id ? { ...u, role: newRole } : u
      ),
    }));
    pushToast('User role updated.');
  }

  function handleToggleTenantStatus(tenantId) {
    setState((prev) => ({
      ...prev,
      tenants: prev.tenants.map((t) =>
        t.id === tenantId
          ? { ...t, subscriptionStatus: t.subscriptionStatus === 'Active' ? 'Suspended' : 'Active' }
          : t
      ),
    }));
    pushToast('Tenant subscription status updated.');
  }

  if (!currentUser) {
    if (authRoute.view === 'landing') {
      return (
        <>
          <MarketingView
            onOpenLogin={() => navigatePublic('login')}
            onOpenSignup={(planId) => navigatePublic('signup', planId)}
            onLaunchDemo={(email) => {
              const res = handleLogin(email, 'demo123');
              if (res.ok) {
                window.location.hash = '#/app';
              } else {
                pushToast(res.error || 'Could not launch sample account.', 'danger');
              }
            }}
          />
          <ToastStack toasts={toasts} />
        </>
      );
    }

    return (
      <>
        <LoginView
          key={`${authRoute.view}-${authRoute.planId}`}
          users={state.users}
          initialMode={authRoute.view === 'signup' ? 'signup' : 'login'}
          initialPlanId={authRoute.planId}
          onBackToHome={() => navigatePublic('landing')}
          onLogin={(email, password) => {
            const res = handleLogin(email, password);
            if (res.ok) window.location.hash = '#/app';
            return res;
          }}
          onRegisterTenant={(payload) => {
            const res = provisionTenant(payload, true);
            if (res.ok) window.location.hash = '#/app';
            return res;
          }}
        />
        <ToastStack toasts={toasts} />
      </>
    );
  }

  const pendingLeaveCount = tenantLeaves.filter((l) => l.status === 'Pending').length;
  const activeEmployeesCount = tenantEmployees.filter((e) => e.status !== 'Inactive').length;

  function renderView() {
    if (effectiveRole === 'SUPER_ADMIN') {
      return (
        <SuperAdminView
          section={activePage}
          state={state}
          onCreateTenant={(p) => provisionTenant(p, false)}
          onToggleTenantStatus={handleToggleTenantStatus}
          onImpersonateTenant={(tid) => {
            setImpersonatedTenantId(tid);
            setActivePage('overview');
          }}
        />
      );
    }

    if (effectiveRole === 'EMPLOYEE') {
      const employeeLeaves = currentEmployee
        ? tenantLeaves.filter((leave) => leave.employeeId === currentEmployee.id)
        : [];
      if (activePage === 'my-leave') {
        return (
          <LeaveView
            mode="employee"
            tenant={activeTenant}
            employees={currentEmployee ? [currentEmployee] : []}
            currentEmployee={currentEmployee}
            leaveRequests={employeeLeaves}
            onSubmitLeave={handleSubmitLeave}
          />
        );
      }
      return (
        <EmployeePortalView
          section={activePage}
          tenant={activeTenant}
          employee={currentEmployee}
          payrollRuns={tenantRuns}
          leaveRequests={employeeLeaves}
          onNavigate={setActivePage}
        />
      );
    }

    // Company Admin & HR Manager
    switch (activePage) {
      case 'employees':
        return (
          <EmployeesView
            userRole={effectiveRole}
            tenant={activeTenant}
            employees={tenantEmployees}
            onSaveEmployee={handleSaveEmployee}
            onDeleteEmployee={handleDeactivateEmployee}
            onNavigate={setActivePage}
          />
        );
      case 'payroll':
        return (
          <PayrollView
            tenant={activeTenant}
            employees={tenantEmployees}
            payrollRuns={tenantRuns}
            autoOpenComposer={autoOpenPayroll}
            onClearAutoOpen={() => setAutoOpenPayroll(false)}
            onSaveRun={handleSavePayrollRun}
            onMarkPaid={handleMarkRunPaid}
            onDeleteDraft={handleDeleteDraft}
          />
        );
      case 'leave':
        return (
          <LeaveView
            mode="admin"
            tenant={activeTenant}
            employees={tenantEmployees}
            leaveRequests={tenantLeaves}
            onApproveLeave={handleApproveLeave}
            onRejectLeave={handleRejectLeave}
            onSubmitLeave={handleSubmitLeave}
            onSetCarryForward={handleSetCarryForward}
          />
        );
      case 'settings':
        return (
          <SettingsView
            key={activeTenant.id}
            tenant={activeTenant}
            canEdit={can(effectiveRole, 'settings.manage')}
            onSaveSettings={handleSaveSettings}
          />
        );
      case 'billing':
        return can(effectiveRole, 'billing.manage') ? (
          <BillingView
            tenant={activeTenant}
            activeEmployeesCount={activeEmployeesCount}
            invoices={tenantInvoices}
            onChangePlan={handleChangePlan}
          />
        ) : null;
      case 'access':
        return can(effectiveRole, 'team.manage') ? (
          <TeamAccessView
            tenant={activeTenant}
            tenantUsers={tenantUsers}
            employees={tenantEmployees}
            onInviteUser={handleInviteUser}
            onChangeUserRole={handleChangeUserRole}
          />
        ) : null;
      case 'overview':
      default:
        return (
          <OverviewView
            tenant={activeTenant}
            employees={tenantEmployees}
            payrollRuns={tenantRuns}
            leaveRequests={tenantLeaves}
            onNavigate={setActivePage}
            onStartPayroll={() => {
              setAutoOpenPayroll(true);
              setActivePage('payroll');
            }}
            onApproveLeave={handleApproveLeave}
            onRejectLeave={handleRejectLeave}
          />
        );
    }
  }

  return (
    <>
      <AppShell
        user={currentUser}
        tenant={activeTenant}
        impersonatingTenant={impersonatingTenant}
        activePage={activePage}
        onNavigate={setActivePage}
        onLogout={handleLogout}
        onExitImpersonation={() => {
          setImpersonatedTenantId(null);
          setActivePage('platform-tenants');
        }}
        onResetDemo={handleResetDemo}
        pendingLeaveCount={pendingLeaveCount}
      >
        {renderView()}
      </AppShell>
      <ToastStack toasts={toasts} />
    </>
  );
}

export default App;
