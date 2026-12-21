import { useState } from 'react';

const roles = [
  { id: 'SUPER_ADMIN', label: 'Super Admin', detail: 'Platform tenants, plans, billing, and audit log.' },
  { id: 'COMPANY_ADMIN', label: 'Company Admin', detail: 'Full company workspace, including settings, billing, and team access.' },
  { id: 'HR_MANAGER', label: 'HR Manager', detail: 'Company operations and payroll; no billing or team-access controls.' },
  { id: 'EMPLOYEE', label: 'Employee', detail: 'Personal payslips, leave, profile, and overview only.' },
];

const runtimeNodes = [
  {
    id: 'entry',
    number: '01',
    title: 'Browser entry',
    caption: 'Vite serves the React app',
    detail: 'The browser loads index.html and src/main.jsx, which mounts the app inside React StrictMode.',
    file: 'index.html · src/main.jsx',
  },
  {
    id: 'app',
    number: '02',
    title: 'Initialize state',
    caption: 'App loads the saved demo data',
    detail: 'App.jsx calls loadState() once. The store reads the Paylite object from localStorage or seeds sample companies and accounts.',
    file: 'src/App.jsx · src/services/store.js · src/data/seedData.js',
  },
  {
    id: 'login',
    number: '03',
    title: 'Sign in',
    caption: 'Check demo credentials and status',
    detail: 'LoginView passes credentials to App. The demo checks the local users list and blocks sign-in to a suspended workspace.',
    file: 'src/components/LoginView.jsx · src/App.jsx',
  },
  {
    id: 'access',
    number: '04',
    title: 'Resolve role',
    caption: 'Choose a role-specific experience',
    detail: 'The user role determines the landing screen, navigation, and which actions the interface exposes. Select a role below to trace its path.',
    file: 'src/services/store.js · src/components/AppShell.jsx · src/App.jsx',
  },
  {
    id: 'scope',
    number: '05',
    title: 'Load workspace data',
    caption: 'Filter records for the active tenant',
    detail: 'Company roles see records filtered by tenantId. Employee views additionally resolve the signed-in user’s employee record and show personal information.',
    file: 'src/App.jsx',
  },
  {
    id: 'work',
    number: '06',
    title: 'Use a feature',
    caption: 'Payroll, employees, leave, and more',
    detail: 'Views render feature screens and call handlers in App.jsx. Payroll calculations, payslips, and CSV export run in the browser.',
    file: 'src/views/ · src/utils/payrollCalc.js',
  },
  {
    id: 'save',
    number: '07',
    title: 'Save changes',
    caption: 'Update React state → localStorage',
    detail: 'Feature handlers update the central state. A React effect serializes it back to localStorage, so it remains in this browser.',
    file: 'src/App.jsx · src/services/store.js',
  },
];

const deploymentNodes = [
  {
    id: 'push',
    number: '01',
    title: 'Push to main',
    caption: 'Or run the workflow manually',
    detail: 'A push to the main branch starts the Pages workflow. The same workflow can also be started with workflow_dispatch.',
    file: '.github/workflows/deploy.yml',
  },
  {
    id: 'install',
    number: '02',
    title: 'Install',
    caption: 'GitHub Actions · Node.js 22',
    detail: 'The build job checks out the repository, sets up Node.js 22, and installs the locked npm dependencies with npm ci.',
    file: '.github/workflows/deploy.yml · package-lock.json',
  },
  {
    id: 'build',
    number: '03',
    title: 'Build',
    caption: 'Vite outputs the static site',
    detail: 'npm run build generates the production site in dist/. Both the main app and this flow page are included in the build.',
    file: 'package.json · vite.config.js',
  },
  {
    id: 'publish',
    number: '04',
    title: 'Deploy',
    caption: 'Publish dist/ to GitHub Pages',
    detail: 'The workflow uploads dist/ as a Pages artifact, then a dependent deploy job publishes it to GitHub Pages.',
    file: '.github/workflows/deploy.yml',
  },
];

export default function FlowDiagram() {
  const [mode, setMode] = useState('runtime');
  const [role, setRole] = useState('COMPANY_ADMIN');
  const [selectedId, setSelectedId] = useState('entry');
  const isRuntime = mode === 'runtime';
  const nodes = isRuntime ? runtimeNodes : deploymentNodes;
  const selectedRole = roles.find((item) => item.id === role);
  const selectedNode = nodes.find((node) => node.id === selectedId) || (
    isRuntime && selectedRole
      ? {
          number: 'ROLE',
          title: selectedRole.label,
          detail: selectedRole.detail,
          file: 'src/services/store.js · src/App.jsx',
        }
      : nodes[0]
  );

  function changeMode(nextMode) {
    setMode(nextMode);
    setSelectedId(nextMode === 'runtime' ? 'entry' : 'push');
  }

  return (
    <main className="flow-page">
      <header className="flow-header">
        <a className="flow-brand" href="./" aria-label="Paylite home">
          <span className="flow-brand-mark" aria-hidden="true">P</span>
          <span>Paylite</span>
        </a>
        <a className="flow-home-link" href="./">Back to app</a>
      </header>

      <section className="flow-intro">
        <p className="flow-eyebrow">HOW IT FITS TOGETHER</p>
        <h1>Follow the flow</h1>
        <p className="flow-lead">
          Explore how Paylite starts, routes users by role, handles company data, and deploys.
          Select any step to see what happens and where it lives in the code.
        </p>
        <div className="flow-tabs" role="tablist" aria-label="Flow type">
          <button
            type="button"
            role="tab"
            aria-selected={isRuntime}
            className={isRuntime ? 'active' : ''}
            onClick={() => changeMode('runtime')}
          >
            App runtime
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={!isRuntime}
            className={!isRuntime ? 'active' : ''}
            onClick={() => changeMode('deployment')}
          >
            Deployment
          </button>
        </div>
      </section>

      {isRuntime && (
        <section className="role-picker" aria-label="Highlight a user role">
          <span className="role-picker-label">Trace a role</span>
          {roles.map((item) => (
            <button
              type="button"
              key={item.id}
              className={`role-chip ${role === item.id ? 'active' : ''}`}
              aria-pressed={role === item.id}
              onClick={() => {
                setRole(item.id);
                setSelectedId(item.id);
              }}
            >
              {item.label}
            </button>
          ))}
        </section>
      )}

      <section className={`flow-board ${isRuntime ? 'runtime-board' : 'deployment-board'}`} aria-label={`${isRuntime ? 'Application runtime' : 'Deployment'} diagram`}>
        {nodes.map((node, index) => (
          <div className="flow-step-wrap" key={node.id}>
            {node.id === 'scope' && isRuntime && (
              <div className="role-branches" aria-label="Role-specific destinations">
                {roles.map((item) => (
                  <button
                    type="button"
                    key={item.id}
                    className={`flow-node role-node ${role === item.id ? 'role-active' : ''} ${selectedId === item.id ? 'selected' : ''}`}
                    aria-pressed={role === item.id}
                    onClick={() => {
                      setRole(item.id);
                      setSelectedId(item.id);
                    }}
                  >
                    <span className="node-number">ROLE</span>
                    <strong>{item.label}</strong>
                    <span className="node-caption">{item.detail}</span>
                  </button>
                ))}
              </div>
            )}
            <button
              type="button"
              className={`flow-node ${selectedId === node.id ? 'selected' : ''}`}
              aria-pressed={selectedId === node.id}
              onClick={() => setSelectedId(node.id)}
            >
              <span className="node-number">{node.number}</span>
              <strong>{node.title}</strong>
              <span className="node-caption">{node.caption}</span>
            </button>
            {index < nodes.length - 1 && <span className="flow-arrow" aria-hidden="true">→</span>}
          </div>
        ))}
      </section>

      <section className="flow-detail" aria-live="polite">
        <div>
          <p className="flow-eyebrow">
            {isRuntime
              ? selectedNode.number === 'ROLE' ? 'ROLE PATH' : `STEP ${selectedNode.number}`
              : `DEPLOY · STEP ${selectedNode.number}`}
          </p>
          <h2>{selectedNode.title}</h2>
          <p>{selectedNode.detail}</p>
          {isRuntime && selectedRole && selectedId !== selectedRole.id && (
            <p className="selected-role-note"><strong>{selectedRole.label}:</strong> {selectedRole.detail}</p>
          )}
        </div>
        <div className="detail-file">
          <span>CODE</span>
          <code>{selectedNode.file}</code>
        </div>
      </section>

      <footer className="flow-footnote">
        <span className="status-dot" />
        This is a frontend demo: authentication and tenant filtering happen in browser code,
        and data is stored in this browser’s localStorage.
      </footer>
    </main>
  );
}
