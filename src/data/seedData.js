import { computeLineItem, getDailyRate, getHourlyRate, roundMoney } from '../utils/payrollCalc';

export const PLANS = [
  {
    id: 'starter',
    name: 'Starter',
    priceMonthly: 29,
    maxEmployees: 10,
    tagline: 'For micro-teams moving off spreadsheets.',
    features: [
      'Up to 10 active employees',
      'Employee records & designations',
      'On-demand payroll runs',
      'Printable payslips & holiday tracking',
    ],
  },
  {
    id: 'growth',
    name: 'Growth',
    priceMonthly: 69,
    maxEmployees: 35,
    tagline: 'For growing teams with mixed schedules.',
    features: [
      'Up to 35 active employees',
      'All payment frequencies & overrides',
      'Holiday pay & overtime multipliers',
      'CSV register export & multi-role access',
    ],
  },
  {
    id: 'scale',
    name: 'Scale',
    priceMonthly: 129,
    maxEmployees: 100,
    tagline: 'For established small businesses.',
    features: [
      'Up to 100 active employees',
      'Custom earnings & off-cycle payouts',
      'Multi-department payroll breakdown',
      'Priority support & full audit trail',
    ],
  },
];

export const ROLE_LABELS = {
  SUPER_ADMIN: 'Super Admin',
  COMPANY_ADMIN: 'Company Admin',
  HR_MANAGER: 'HR Manager',
  EMPLOYEE: 'Employee',
};

function makeSeedLine(emp, freq, { holidayDays = 0, overtimeHours = 0, bonus = 0, otherDeductions = 0 } = {}, taxFallback = 18) {
  const periods = freq === 'weekly' ? 52 : freq === 'biweekly' ? 26 : freq === 'semimonthly' ? 24 : 12;
  const stdHours = freq === 'weekly' ? 40 : freq === 'biweekly' ? 80 : freq === 'semimonthly' ? 86.67 : 173.33;
  const basePay = emp.payType === 'hourly' ? roundMoney(stdHours * emp.basePay) : roundMoney(emp.basePay / periods);
  return computeLineItem({
    employeeId: emp.id,
    employeeCode: emp.code,
    employeeName: emp.fullName,
    designation: emp.designation,
    department: emp.department,
    payType: emp.payType,
    included: true,
    regularHours: emp.payType === 'hourly' ? stdHours : 0,
    basePay,
    dailyRate: getDailyRate(emp),
    hourlyRate: getHourlyRate(emp),
    holidayDays,
    holidayMultiplier: emp.holidayPayMultiplier || 1,
    overtimeHours,
    overtimeMultiplier: emp.overtimeMultiplier || 1.5,
    bonus,
    taxRate: emp.taxRate ?? taxFallback,
    otherDeductions,
    bankLast4: emp.bankLast4,
  });
}

function summarize(items) {
  return items.reduce(
    (acc, i) => ({
      employeeCount: acc.employeeCount + 1,
      totalBase: roundMoney(acc.totalBase + i.basePay),
      totalHoliday: roundMoney(acc.totalHoliday + i.holidayPay),
      totalOvertime: roundMoney(acc.totalOvertime + i.overtimePay),
      totalBonus: roundMoney(acc.totalBonus + i.bonus),
      totalGross: roundMoney(acc.totalGross + i.grossPay),
      totalTax: roundMoney(acc.totalTax + i.taxAmount),
      totalDeductions: roundMoney(acc.totalDeductions + i.totalDeductions),
      totalNet: roundMoney(acc.totalNet + i.netPay),
    }),
    {
      employeeCount: 0,
      totalBase: 0,
      totalHoliday: 0,
      totalOvertime: 0,
      totalBonus: 0,
      totalGross: 0,
      totalTax: 0,
      totalDeductions: 0,
      totalNet: 0,
    }
  );
}

export function createSeedData() {
  const tenants = [
    {
      id: 't-harbor',
      name: 'Harbor Coffee Roasters',
      industry: 'Specialty Coffee & Retail',
      location: 'Portland, OR',
      contactEmail: 'elena@harborcoffee.co',
      taxId: 'EIN 84-2910443',
      currency: 'USD',
      planId: 'growth',
      subscriptionStatus: 'Active',
      nextBillingDate: '2027-01-05',
      createdAt: '2026-04-12',
      settings: {
        defaultFrequency: 'biweekly',
        payDayLabel: 'Every other Friday',
        defaultTaxRate: 18,
        overtimeMultiplier: 1.5,
        holidayMultiplier: 1.5,
        defaultHolidayDays: 18,
      },
    },
    {
      id: 't-kite',
      name: 'Kite & Compass Studio',
      industry: 'Design & Branding Agency',
      location: 'Austin, TX',
      contactEmail: 'omar@kitecompass.design',
      taxId: 'EIN 77-6120985',
      currency: 'USD',
      planId: 'starter',
      subscriptionStatus: 'Active',
      nextBillingDate: '2027-01-12',
      createdAt: '2026-07-03',
      settings: {
        defaultFrequency: 'monthly',
        payDayLabel: 'Last business day of month',
        defaultTaxRate: 20,
        overtimeMultiplier: 1.5,
        holidayMultiplier: 1.0,
        defaultHolidayDays: 20,
      },
    },
    {
      id: 't-verbena',
      name: 'Verbena Bakery Co.',
      industry: 'Artisan Bakery & Wholesale',
      location: 'Seattle, WA',
      contactEmail: 'priya@verbenabakery.co',
      taxId: 'EIN 91-4402817',
      currency: 'USD',
      planId: 'scale',
      subscriptionStatus: 'Active',
      nextBillingDate: '2027-01-01',
      createdAt: '2026-02-18',
      settings: {
        defaultFrequency: 'weekly',
        payDayLabel: 'Every Friday',
        defaultTaxRate: 16,
        overtimeMultiplier: 1.5,
        holidayMultiplier: 1.5,
        defaultHolidayDays: 15,
      },
    },
  ];

  const users = [
    {
      id: 'u-super',
      tenantId: null,
      employeeId: null,
      name: 'Maya Chen',
      email: 'maya@paylite.app',
      password: 'demo123',
      role: 'SUPER_ADMIN',
      title: 'Platform Owner',
    },
    {
      id: 'u-h-admin',
      tenantId: 't-harbor',
      employeeId: 'emp-h1',
      name: 'Elena Rostova',
      email: 'elena@harborcoffee.co',
      password: 'demo123',
      role: 'COMPANY_ADMIN',
      title: 'Founder & Owner',
    },
    {
      id: 'u-h-hr',
      tenantId: 't-harbor',
      employeeId: 'emp-h2',
      name: 'Devon Brooks',
      email: 'devon@harborcoffee.co',
      password: 'demo123',
      role: 'HR_MANAGER',
      title: 'People & Payroll Lead',
    },
    {
      id: 'u-h-emp',
      tenantId: 't-harbor',
      employeeId: 'emp-h4',
      name: 'Sam Patel',
      email: 'sam@harborcoffee.co',
      password: 'demo123',
      role: 'EMPLOYEE',
      title: 'Head Roaster',
    },
    {
      id: 'u-h-emp-zero',
      tenantId: 't-harbor',
      employeeId: 'emp-h9',
      name: 'Tessa Lindholm',
      email: 'tessa@harborcoffee.co',
      password: 'demo123',
      role: 'EMPLOYEE',
      title: 'Inventory Coordinator',
    },
    {
      id: 'u-k-admin',
      tenantId: 't-kite',
      employeeId: 'emp-k1',
      name: 'Omar Farah',
      email: 'omar@kitecompass.design',
      password: 'demo123',
      role: 'COMPANY_ADMIN',
      title: 'Managing Partner',
    },
    {
      id: 'u-v-hr',
      tenantId: 't-verbena',
      employeeId: 'emp-v2',
      name: 'Priya Nair',
      email: 'priya@verbenabakery.co',
      password: 'demo123',
      role: 'HR_MANAGER',
      title: 'Operations Lead',
    },
  ];

  const employees = [
    // Harbor Coffee Roasters (10 employees)
    {
      id: 'emp-h1', tenantId: 't-harbor', code: 'HCR-001', fullName: 'Elena Rostova',
      email: 'elena@harborcoffee.co', phone: '(503) 555-0112', designation: 'Founder & Owner',
      department: 'Leadership', employmentType: 'Full-time', status: 'Active', joiningDate: '2023-03-01',
      payType: 'salary', basePay: 96000, payFrequencyOverride: '', taxRate: 22, taxId: '•••-••-4810',
      holidayAllowance: 20, holidayUsed: 6, carryForwardByYear: { 2026: 2 }, holidayPayMultiplier: 1.0, overtimeMultiplier: 1.0,
      bankName: 'First Pacific Bank', bankLast4: '4821', routingCode: '123000220', emergencyContact: 'Victor Rostov · (503) 555-0113',
    },
    {
      id: 'emp-h2', tenantId: 't-harbor', code: 'HCR-002', fullName: 'Devon Brooks',
      email: 'devon@harborcoffee.co', phone: '(503) 555-0148', designation: 'People & Payroll Lead',
      department: 'Operations', employmentType: 'Full-time', status: 'Active', joiningDate: '2024-01-15',
      payType: 'salary', basePay: 72000, payFrequencyOverride: '', taxRate: 19, taxId: '•••-••-2291',
      holidayAllowance: 18, holidayUsed: 5, carryForwardByYear: {}, holidayPayMultiplier: 1.5, overtimeMultiplier: 1.5,
      bankName: 'Mercury Checking', bankLast4: '9042', routingCode: '021000021', emergencyContact: 'Jordan Brooks · (503) 555-0149',
    },
    {
      id: 'emp-h3', tenantId: 't-harbor', code: 'HCR-003', fullName: 'Nadia Okafor',
      email: 'nadia@harborcoffee.co', phone: '(503) 555-0174', designation: 'Wholesale Account Manager',
      department: 'Sales', employmentType: 'Full-time', status: 'Active', joiningDate: '2024-05-06',
      payType: 'salary', basePay: 68000, payFrequencyOverride: '', taxRate: 18, taxId: '•••-••-6634',
      holidayAllowance: 18, holidayUsed: 4, carryForwardByYear: {}, holidayPayMultiplier: 1.5, overtimeMultiplier: 1.5,
      bankName: 'Columbia Credit Union', bankLast4: '3317', routingCode: '323070380', emergencyContact: 'Tobi Okafor · (503) 555-0175',
    },
    {
      id: 'emp-h4', tenantId: 't-harbor', code: 'HCR-004', fullName: 'Sam Patel',
      email: 'sam@harborcoffee.co', phone: '(503) 555-0192', designation: 'Head Roaster',
      department: 'Roastery', employmentType: 'Full-time', status: 'Active', joiningDate: '2023-08-21',
      payType: 'salary', basePay: 65000, payFrequencyOverride: '', taxRate: 18, taxId: '•••-••-1940',
      holidayAllowance: 18, holidayUsed: 5, carryForwardByYear: { 2026: 2 }, holidayPayMultiplier: 1.5, overtimeMultiplier: 1.5,
      bankName: 'First Pacific Bank', bankLast4: '7764', routingCode: '123000220', emergencyContact: 'Anjali Patel · (503) 555-0193',
    },
    {
      id: 'emp-h5', tenantId: 't-harbor', code: 'HCR-005', fullName: 'Clara Morales',
      email: 'clara@harborcoffee.co', phone: '(503) 555-0205', designation: 'Production Roaster',
      department: 'Roastery', employmentType: 'Full-time', status: 'Active', joiningDate: '2025-02-10',
      payType: 'hourly', basePay: 26, payFrequencyOverride: '', taxRate: 15, taxId: '•••-••-8812',
      holidayAllowance: 15, holidayUsed: 3, carryForwardByYear: {}, holidayPayMultiplier: 1.5, overtimeMultiplier: 1.5,
      bankName: 'Oregon Coast Bank', bankLast4: '5190', routingCode: '123205054', emergencyContact: 'Mateo Morales · (503) 555-0206',
    },
    {
      id: 'emp-h6', tenantId: 't-harbor', code: 'HCR-006', fullName: 'Liam Gallagher',
      email: 'liam@harborcoffee.co', phone: '(503) 555-0218', designation: 'Cafe Shift Lead',
      department: 'Retail', employmentType: 'Full-time', status: 'Active', joiningDate: '2024-09-02',
      payType: 'hourly', basePay: 24, payFrequencyOverride: '', taxRate: 15, taxId: '•••-••-3109',
      holidayAllowance: 15, holidayUsed: 6, carryForwardByYear: {}, holidayPayMultiplier: 1.5, overtimeMultiplier: 1.5,
      bankName: 'Chase Personal', bankLast4: '6428', routingCode: '325070760', emergencyContact: 'Fiona Gallagher · (503) 555-0219',
    },
    {
      id: 'emp-h7', tenantId: 't-harbor', code: 'HCR-007', fullName: 'Hana Takahashi',
      email: 'hana@harborcoffee.co', phone: '(503) 555-0231', designation: 'Quality & Cupping Specialist',
      department: 'Roastery', employmentType: 'Full-time', status: 'Active', joiningDate: '2025-04-01',
      payType: 'salary', basePay: 58000, payFrequencyOverride: '', taxRate: 17, taxId: '•••-••-7751',
      holidayAllowance: 18, holidayUsed: 2, carryForwardByYear: { 2026: 1 }, holidayPayMultiplier: 1.5, overtimeMultiplier: 1.5,
      bankName: 'Mercury Checking', bankLast4: '1183', routingCode: '021000021', emergencyContact: 'Kenji Takahashi · (503) 555-0232',
    },
    {
      id: 'emp-h8', tenantId: 't-harbor', code: 'HCR-008', fullName: 'Benny Alvarez',
      email: 'benny@harborcoffee.co', phone: '(503) 555-0244', designation: 'Barista',
      department: 'Retail', employmentType: 'Part-time', status: 'Active', joiningDate: '2025-08-14',
      payType: 'hourly', basePay: 20, payFrequencyOverride: 'weekly', taxRate: 12, taxId: '•••-••-9023',
      holidayAllowance: 10, holidayUsed: 1, carryForwardByYear: {}, holidayPayMultiplier: 1.5, overtimeMultiplier: 1.5,
      bankName: 'Columbia Credit Union', bankLast4: '4055', routingCode: '323070380', emergencyContact: 'Rosa Alvarez · (503) 555-0245',
    },
    {
      id: 'emp-h9', tenantId: 't-harbor', code: 'HCR-009', fullName: 'Tessa Lindholm',
      email: 'tessa@harborcoffee.co', phone: '(503) 555-0269', designation: 'Inventory Coordinator',
      department: 'Operations', employmentType: 'Full-time', status: 'On Leave', joiningDate: '2024-11-18',
      payType: 'salary', basePay: 52000, payFrequencyOverride: '', taxRate: 16, taxId: '•••-••-5582',
      holidayAllowance: 18, holidayUsed: 18, carryForwardByYear: {}, holidayPayMultiplier: 1.5, overtimeMultiplier: 1.5,
      bankName: 'First Pacific Bank', bankLast4: '8829', routingCode: '123000220', emergencyContact: 'Erik Lindholm · (503) 555-0270',
    },
    {
      id: 'emp-h10', tenantId: 't-harbor', code: 'HCR-010', fullName: 'Marcus Reid',
      email: 'marcus@harborcoffee.co', phone: '(503) 555-0287', designation: 'Brand Photographer',
      department: 'Sales', employmentType: 'Contractor', status: 'Active', joiningDate: '2026-01-10',
      payType: 'hourly', basePay: 45, payFrequencyOverride: 'monthly', taxRate: 0, taxId: '•••-••-3411',
      holidayAllowance: 0, holidayUsed: 0, holidayPayMultiplier: 1.0, overtimeMultiplier: 1.0,
      bankName: 'Chase Business', bankLast4: '2201', routingCode: '325070760', emergencyContact: 'Nina Reid · (503) 555-0288',
    },

    // Kite & Compass Studio (6 employees)
    {
      id: 'emp-k1', tenantId: 't-kite', code: 'KCS-001', fullName: 'Omar Farah',
      email: 'omar@kitecompass.design', phone: '(512) 555-0301', designation: 'Managing Partner',
      department: 'Leadership', employmentType: 'Full-time', status: 'Active', joiningDate: '2022-06-01',
      payType: 'salary', basePay: 112000, payFrequencyOverride: '', taxRate: 22, taxId: '•••-••-1129',
      holidayAllowance: 20, holidayUsed: 7, holidayPayMultiplier: 1.0, overtimeMultiplier: 1.0,
      bankName: 'Frost Bank', bankLast4: '7120', routingCode: '114000093', emergencyContact: 'Leila Farah · (512) 555-0302',
    },
    {
      id: 'emp-k2', tenantId: 't-kite', code: 'KCS-002', fullName: 'Mina Kwon',
      email: 'mina@kitecompass.design', phone: '(512) 555-0318', designation: 'Creative Director',
      department: 'Design', employmentType: 'Full-time', status: 'Active', joiningDate: '2023-02-14',
      payType: 'salary', basePay: 98000, payFrequencyOverride: '', taxRate: 21, taxId: '•••-••-4402',
      holidayAllowance: 20, holidayUsed: 8, holidayPayMultiplier: 1.0, overtimeMultiplier: 1.5,
      bankName: 'Mercury Checking', bankLast4: '3901', routingCode: '021000021', emergencyContact: 'David Kwon · (512) 555-0319',
    },
    {
      id: 'emp-k3', tenantId: 't-kite', code: 'KCS-003', fullName: 'Gabe Torres',
      email: 'gabe@kitecompass.design', phone: '(512) 555-0334', designation: 'Senior Product Designer',
      department: 'Design', employmentType: 'Full-time', status: 'Active', joiningDate: '2024-03-04',
      payType: 'salary', basePay: 88000, payFrequencyOverride: '', taxRate: 20, taxId: '•••-••-7783',
      holidayAllowance: 20, holidayUsed: 4, holidayPayMultiplier: 1.0, overtimeMultiplier: 1.5,
      bankName: 'Chase Personal', bankLast4: '5514', routingCode: '111000614', emergencyContact: 'Sofia Torres · (512) 555-0335',
    },
    {
      id: 'emp-k4', tenantId: 't-kite', code: 'KCS-004', fullName: 'Rachel Boateng',
      email: 'rachel@kitecompass.design', phone: '(512) 555-0347', designation: 'Frontend Developer',
      department: 'Engineering', employmentType: 'Full-time', status: 'Active', joiningDate: '2024-10-01',
      payType: 'salary', basePay: 92000, payFrequencyOverride: '', taxRate: 20, taxId: '•••-••-6210',
      holidayAllowance: 20, holidayUsed: 3, holidayPayMultiplier: 1.0, overtimeMultiplier: 1.5,
      bankName: 'Ally Bank', bankLast4: '8492', routingCode: '124003116', emergencyContact: 'Kwame Boateng · (512) 555-0348',
    },
    {
      id: 'emp-k5', tenantId: 't-kite', code: 'KCS-005', fullName: 'Noah Lind',
      email: 'noah@kitecompass.design', phone: '(512) 555-0359', designation: 'Client Producer',
      department: 'Operations', employmentType: 'Full-time', status: 'Active', joiningDate: '2025-05-12',
      payType: 'salary', basePay: 66000, payFrequencyOverride: '', taxRate: 18, taxId: '•••-••-9921',
      holidayAllowance: 20, holidayUsed: 5, holidayPayMultiplier: 1.0, overtimeMultiplier: 1.5,
      bankName: 'Frost Bank', bankLast4: '2047', routingCode: '114000093', emergencyContact: 'Emma Lind · (512) 555-0360',
    },
    {
      id: 'emp-k6', tenantId: 't-kite', code: 'KCS-006', fullName: 'Sienna Park',
      email: 'sienna@kitecompass.design', phone: '(512) 555-0375', designation: 'Motion Designer',
      department: 'Design', employmentType: 'Contractor', status: 'Active', joiningDate: '2026-06-01',
      payType: 'hourly', basePay: 65, payFrequencyOverride: '', taxRate: 0, taxId: '•••-••-5018',
      holidayAllowance: 0, holidayUsed: 0, holidayPayMultiplier: 1.0, overtimeMultiplier: 1.0,
      bankName: 'Mercury Checking', bankLast4: '6104', routingCode: '021000021', emergencyContact: 'Jin Park · (512) 555-0376',
    },

    // Verbena Bakery Co. (8 employees)
    {
      id: 'emp-v1', tenantId: 't-verbena', code: 'VBC-001', fullName: 'Marco Bellini',
      email: 'marco@verbenabakery.co', phone: '(206) 555-0401', designation: 'Owner & Head Baker',
      department: 'Bakery', employmentType: 'Full-time', status: 'Active', joiningDate: '2021-09-10',
      payType: 'salary', basePay: 86000, payFrequencyOverride: '', taxRate: 19, taxId: '•••-••-2381',
      holidayAllowance: 15, holidayUsed: 3, holidayPayMultiplier: 1.5, overtimeMultiplier: 1.5,
      bankName: 'BECU', bankLast4: '1492', routingCode: '325081403', emergencyContact: 'Giulia Bellini · (206) 555-0402',
    },
    {
      id: 'emp-v2', tenantId: 't-verbena', code: 'VBC-002', fullName: 'Priya Nair',
      email: 'priya@verbenabakery.co', phone: '(206) 555-0412', designation: 'Operations Lead',
      department: 'Operations', employmentType: 'Full-time', status: 'Active', joiningDate: '2023-04-03',
      payType: 'salary', basePay: 68000, payFrequencyOverride: '', taxRate: 17, taxId: '•••-••-5190',
      holidayAllowance: 15, holidayUsed: 4, holidayPayMultiplier: 1.5, overtimeMultiplier: 1.5,
      bankName: 'BECU', bankLast4: '8021', routingCode: '325081403', emergencyContact: 'Arjun Nair · (206) 555-0413',
    },
    {
      id: 'emp-v3', tenantId: 't-verbena', code: 'VBC-003', fullName: 'Tomas Novak',
      email: 'tomas@verbenabakery.co', phone: '(206) 555-0428', designation: 'Lead Viennoiserie Baker',
      department: 'Bakery', employmentType: 'Full-time', status: 'Active', joiningDate: '2023-11-06',
      payType: 'hourly', basePay: 29, payFrequencyOverride: '', taxRate: 16, taxId: '•••-••-7741',
      holidayAllowance: 15, holidayUsed: 5, holidayPayMultiplier: 1.5, overtimeMultiplier: 1.5,
      bankName: 'KeyBank', bankLast4: '3398', routingCode: '125000574', emergencyContact: 'Petra Novak · (206) 555-0429',
    },
    {
      id: 'emp-v4', tenantId: 't-verbena', code: 'VBC-004', fullName: 'Aisha Mensah',
      email: 'aisha@verbenabakery.co', phone: '(206) 555-0435', designation: 'Pastry Chef',
      department: 'Bakery', employmentType: 'Full-time', status: 'Active', joiningDate: '2024-06-17',
      payType: 'hourly', basePay: 27, payFrequencyOverride: '', taxRate: 15, taxId: '•••-••-6612',
      holidayAllowance: 15, holidayUsed: 2, holidayPayMultiplier: 1.5, overtimeMultiplier: 1.5,
      bankName: 'BECU', bankLast4: '5710', routingCode: '325081403', emergencyContact: 'Kojo Mensah · (206) 555-0436',
    },
    {
      id: 'emp-v5', tenantId: 't-verbena', code: 'VBC-005', fullName: 'Owen Kowalski',
      email: 'owen@verbenabakery.co', phone: '(206) 555-0449', designation: 'Wholesale Driver',
      department: 'Logistics', employmentType: 'Full-time', status: 'Active', joiningDate: '2024-08-26',
      payType: 'hourly', basePay: 25, payFrequencyOverride: '', taxRate: 14, taxId: '•••-••-8803',
      holidayAllowance: 15, holidayUsed: 6, holidayPayMultiplier: 1.5, overtimeMultiplier: 1.5,
      bankName: 'Chase Personal', bankLast4: '4490', routingCode: '325070760', emergencyContact: 'Marta Kowalski · (206) 555-0450',
    },
    {
      id: 'emp-v6', tenantId: 't-verbena', code: 'VBC-006', fullName: 'Jade Nguyen',
      email: 'jade@verbenabakery.co', phone: '(206) 555-0462', designation: 'Counter Supervisor',
      department: 'Retail', employmentType: 'Full-time', status: 'Active', joiningDate: '2025-01-20',
      payType: 'hourly', basePay: 24, payFrequencyOverride: '', taxRate: 14, taxId: '•••-••-3277',
      holidayAllowance: 15, holidayUsed: 3, holidayPayMultiplier: 1.5, overtimeMultiplier: 1.5,
      bankName: 'BECU', bankLast4: '9134', routingCode: '325081403', emergencyContact: 'Minh Nguyen · (206) 555-0463',
    },
    {
      id: 'emp-v7', tenantId: 't-verbena', code: 'VBC-007', fullName: 'Caleb Foster',
      email: 'caleb@verbenabakery.co', phone: '(206) 555-0475', designation: 'Night Mixer',
      department: 'Bakery', employmentType: 'Full-time', status: 'Active', joiningDate: '2025-09-08',
      payType: 'hourly', basePay: 26, payFrequencyOverride: '', taxRate: 15, taxId: '•••-••-1028',
      holidayAllowance: 15, holidayUsed: 1, holidayPayMultiplier: 1.5, overtimeMultiplier: 1.5,
      bankName: 'KeyBank', bankLast4: '6821', routingCode: '125000574', emergencyContact: 'Grace Foster · (206) 555-0476',
    },
    {
      id: 'emp-v8', tenantId: 't-verbena', code: 'VBC-008', fullName: 'Sofia Rossi',
      email: 'sofia@verbenabakery.co', phone: '(206) 555-0488', designation: 'Bakery Clerk',
      department: 'Retail', employmentType: 'Part-time', status: 'Active', joiningDate: '2026-03-02',
      payType: 'hourly', basePay: 21, payFrequencyOverride: '', taxRate: 12, taxId: '•••-••-4951',
      holidayAllowance: 10, holidayUsed: 1, holidayPayMultiplier: 1.5, overtimeMultiplier: 1.5,
      bankName: 'BECU', bankLast4: '2741', routingCode: '325081403', emergencyContact: 'Luca Rossi · (206) 555-0489',
    },
  ];

  // Helper to get employees of a tenant
  const harborEmps = employees.filter((e) => e.tenantId === 't-harbor' && e.status !== 'Inactive');
  const kiteEmps = employees.filter((e) => e.tenantId === 't-kite');
  const verbenaEmps = employees.filter((e) => e.tenantId === 't-verbena');

  const hRun1Items = harborEmps.map((e) =>
    makeSeedLine(e, 'biweekly', {
      holidayDays: e.id === 'emp-h4' ? 1 : 0,
      overtimeHours: e.id === 'emp-h5' ? 4 : e.id === 'emp-h6' ? 3 : 0,
    })
  );
  const hRun2Items = harborEmps.map((e) =>
    makeSeedLine(e, 'biweekly', {
      holidayDays: e.id === 'emp-h6' ? 1 : e.id === 'emp-h9' ? 2 : 0,
      overtimeHours: e.id === 'emp-h5' ? 2 : 0,
      bonus: e.id === 'emp-h3' ? 450 : 0,
    })
  );
  const hRun3Items = harborEmps.map((e) =>
    makeSeedLine(e, 'biweekly', {
      holidayDays: e.id === 'emp-h4' ? 1 : e.id === 'emp-h5' ? 1 : 0,
      overtimeHours: e.id === 'emp-h6' ? 5 : 0,
    })
  );
  const hDraftItems = harborEmps.map((e) =>
    makeSeedLine(e, 'biweekly', {
      bonus: e.id === 'emp-h4' ? 250 : 0,
      holidayDays: e.id === 'emp-h7' ? 1 : 0,
    })
  );

  const kRun1Items = kiteEmps.map((e) =>
    makeSeedLine(e, 'monthly', { bonus: e.id === 'emp-k3' ? 500 : 0 }, 20)
  );
  const kRun2Items = kiteEmps.map((e) =>
    makeSeedLine(e, 'monthly', { holidayDays: e.id === 'emp-k2' ? 2 : 0 }, 20)
  );

  const vRun1Items = verbenaEmps.map((e) =>
    makeSeedLine(e, 'weekly', { overtimeHours: e.id === 'emp-v3' ? 4 : e.id === 'emp-v7' ? 6 : 0 }, 16)
  );
  const vRun2Items = verbenaEmps.map((e) =>
    makeSeedLine(e, 'weekly', { holidayDays: e.id === 'emp-v4' ? 1 : 0, overtimeHours: e.id === 'emp-v5' ? 3 : 0 }, 16)
  );
  const vRun3Items = verbenaEmps.map((e) =>
    makeSeedLine(e, 'weekly', { bonus: e.id === 'emp-v2' ? 300 : 0, overtimeHours: e.id === 'emp-v3' ? 5 : 0 }, 16)
  );

  const payrollRuns = [
    {
      id: 'run-h-101', tenantId: 't-harbor', code: 'PR-2026-22', label: 'Bi-weekly Payroll · Nov 2',
      frequency: 'biweekly', periodStart: '2026-10-19', periodEnd: '2026-11-01', payDate: '2026-11-06',
      status: 'Paid', notes: 'Regular bi-weekly cycle with Thanksgiving prep overtime.', createdBy: 'Devon Brooks',
      items: hRun1Items, summary: summarize(hRun1Items),
    },
    {
      id: 'run-h-102', tenantId: 't-harbor', code: 'PR-2026-23', label: 'Bi-weekly Payroll · Nov 16',
      frequency: 'biweekly', periodStart: '2026-11-02', periodEnd: '2026-11-15', payDate: '2026-11-20',
      status: 'Paid', notes: 'Includes wholesale commission bonus for Nadia.', createdBy: 'Devon Brooks',
      items: hRun2Items, summary: summarize(hRun2Items),
    },
    {
      id: 'run-h-103', tenantId: 't-harbor', code: 'PR-2026-24', label: 'Bi-weekly Payroll · Nov 30',
      frequency: 'biweekly', periodStart: '2026-11-16', periodEnd: '2026-11-29', payDate: '2026-12-04',
      status: 'Paid', notes: 'Thanksgiving holiday pay applied for roastery team.', createdBy: 'Elena Rostova',
      items: hRun3Items, summary: summarize(hRun3Items),
    },
    {
      id: 'run-h-104', tenantId: 't-harbor', code: 'PR-2026-25', label: 'Bi-weekly Payroll · Dec 14',
      frequency: 'biweekly', periodStart: '2026-11-30', periodEnd: '2026-12-13', payDate: '2026-12-18',
      status: 'Draft', notes: 'Year-end review draft — ready for HR approval.', createdBy: 'Devon Brooks',
      items: hDraftItems, summary: summarize(hDraftItems),
    },
    {
      id: 'run-k-101', tenantId: 't-kite', code: 'PR-2026-10', label: 'Monthly Payroll · October',
      frequency: 'monthly', periodStart: '2026-10-01', periodEnd: '2026-10-31', payDate: '2026-10-30',
      status: 'Paid', notes: 'October retainer cycle + design award bonus.', createdBy: 'Omar Farah',
      items: kRun1Items, summary: summarize(kRun1Items),
    },
    {
      id: 'run-k-102', tenantId: 't-kite', code: 'PR-2026-11', label: 'Monthly Payroll · November',
      frequency: 'monthly', periodStart: '2026-11-01', periodEnd: '2026-11-30', payDate: '2026-11-30',
      status: 'Paid', notes: 'November monthly payroll.', createdBy: 'Omar Farah',
      items: kRun2Items, summary: summarize(kRun2Items),
    },
    {
      id: 'run-v-101', tenantId: 't-verbena', code: 'PR-2026-48', label: 'Weekly Payroll · W48',
      frequency: 'weekly', periodStart: '2026-11-23', periodEnd: '2026-11-29', payDate: '2026-12-04',
      status: 'Paid', notes: 'Heavy holiday loaf production week.', createdBy: 'Priya Nair',
      items: vRun1Items, summary: summarize(vRun1Items),
    },
    {
      id: 'run-v-102', tenantId: 't-verbena', code: 'PR-2026-49', label: 'Weekly Payroll · W49',
      frequency: 'weekly', periodStart: '2026-11-30', periodEnd: '2026-12-06', payDate: '2026-12-11',
      status: 'Paid', notes: 'Regular weekly payroll.', createdBy: 'Priya Nair',
      items: vRun2Items, summary: summarize(vRun2Items),
    },
    {
      id: 'run-v-103', tenantId: 't-verbena', code: 'PR-2026-50', label: 'Weekly Payroll · W50',
      frequency: 'weekly', periodStart: '2026-12-07', periodEnd: '2026-12-13', payDate: '2026-12-18',
      status: 'Paid', notes: 'Winter wholesale peak payout.', createdBy: 'Priya Nair',
      items: vRun3Items, summary: summarize(vRun3Items),
    },
  ];

  const leaveRequests = [
    // Harbor Coffee Roasters — 2027 / 2026 / 2025 (18 rows for pagination & Y/M/D filters)
    {
      id: 'lv-2', tenantId: 't-harbor', employeeId: 'emp-h5', employeeName: 'Clara Morales',
      type: 'Paid Time Off', startDate: '2027-01-04', endDate: '2027-01-05', days: 2,
      paid: true, status: 'Pending', reason: 'Short trip after year-end roasting rush.', createdAt: '2026-12-17',
    },
    {
      id: 'lv-1', tenantId: 't-harbor', employeeId: 'emp-h4', employeeName: 'Sam Patel',
      type: 'Holiday Pay', startDate: '2026-12-24', endDate: '2026-12-26', days: 2,
      paid: true, status: 'Pending', reason: 'Christmas holiday break with family.', createdAt: '2026-12-14',
    },
    {
      id: 'lv-h9-1', tenantId: 't-harbor', employeeId: 'emp-h9', employeeName: 'Tessa Lindholm',
      type: 'Paid Time Off', startDate: '2026-12-07', endDate: '2026-12-18', days: 10,
      paid: true, status: 'Approved', reason: 'Extended family travel (uses final 2026 balance).', createdAt: '2026-11-20',
    },
    {
      id: 'lv-3', tenantId: 't-harbor', employeeId: 'emp-h7', employeeName: 'Hana Takahashi',
      type: 'Holiday Pay', startDate: '2026-11-26', endDate: '2026-11-27', days: 2,
      paid: true, status: 'Approved', reason: 'Thanksgiving holiday pay.', createdAt: '2026-11-12',
    },
    {
      id: 'lv-h4-a', tenantId: 't-harbor', employeeId: 'emp-h4', employeeName: 'Sam Patel',
      type: 'Paid Time Off', startDate: '2026-10-12', endDate: '2026-10-14', days: 3,
      paid: true, status: 'Approved', reason: 'Autumn hiking trip.', createdAt: '2026-09-28',
    },
    {
      id: 'lv-h6-a', tenantId: 't-harbor', employeeId: 'emp-h6', employeeName: 'Liam Gallagher',
      type: 'Paid Time Off', startDate: '2026-09-14', endDate: '2026-09-19', days: 6,
      paid: true, status: 'Approved', reason: 'Coast week vacation.', createdAt: '2026-08-25',
    },
    {
      id: 'lv-h1-a', tenantId: 't-harbor', employeeId: 'emp-h1', employeeName: 'Elena Rostova',
      type: 'Paid Time Off', startDate: '2026-08-10', endDate: '2026-08-15', days: 6,
      paid: true, status: 'Approved', reason: 'Annual summer break.', createdAt: '2026-07-18',
    },
    {
      id: 'lv-h9-2', tenantId: 't-harbor', employeeId: 'emp-h9', employeeName: 'Tessa Lindholm',
      type: 'Sick Leave', startDate: '2026-07-06', endDate: '2026-07-13', days: 8,
      paid: true, status: 'Approved', reason: 'Medical recovery leave.', createdAt: '2026-07-02',
    },
    {
      id: 'lv-h2-a', tenantId: 't-harbor', employeeId: 'emp-h2', employeeName: 'Devon Brooks',
      type: 'Paid Time Off', startDate: '2026-06-15', endDate: '2026-06-19', days: 5,
      paid: true, status: 'Approved', reason: 'Family reunion in Denver.', createdAt: '2026-05-20',
    },
    {
      id: 'lv-h3-a', tenantId: 't-harbor', employeeId: 'emp-h3', employeeName: 'Nadia Okafor',
      type: 'Paid Time Off', startDate: '2026-05-18', endDate: '2026-05-21', days: 4,
      paid: true, status: 'Approved', reason: 'Spring break getaway.', createdAt: '2026-05-01',
    },
    {
      id: 'lv-h5-a', tenantId: 't-harbor', employeeId: 'emp-h5', employeeName: 'Clara Morales',
      type: 'Holiday Pay', startDate: '2026-04-06', endDate: '2026-04-08', days: 3,
      paid: true, status: 'Approved', reason: 'Spring holiday days.', createdAt: '2026-03-21',
    },
    {
      id: 'lv-h4-b', tenantId: 't-harbor', employeeId: 'emp-h4', employeeName: 'Sam Patel',
      type: 'Holiday Pay', startDate: '2026-02-16', endDate: '2026-02-17', days: 2,
      paid: true, status: 'Approved', reason: 'Presidents Day long weekend.', createdAt: '2026-02-02',
    },
    {
      id: 'lv-h8-a', tenantId: 't-harbor', employeeId: 'emp-h8', employeeName: 'Benny Alvarez',
      type: 'Sick Leave', startDate: '2026-01-22', endDate: '2026-01-22', days: 1,
      paid: true, status: 'Approved', reason: 'Clinic appointment.', createdAt: '2026-01-21',
    },
    // 2025 Historical Vacations (drives carry-forward eligibility preview)
    {
      id: 'lv-h4-25', tenantId: 't-harbor', employeeId: 'emp-h4', employeeName: 'Sam Patel',
      type: 'Paid Time Off', startDate: '2025-11-10', endDate: '2025-11-24', days: 15,
      paid: true, status: 'Approved', reason: '2025 annual vacations & holiday break.', createdAt: '2025-10-15',
    },
    {
      id: 'lv-h1-25', tenantId: 't-harbor', employeeId: 'emp-h1', employeeName: 'Elena Rostova',
      type: 'Paid Time Off', startDate: '2025-09-01', endDate: '2025-09-14', days: 14,
      paid: true, status: 'Approved', reason: '2025 summer & fall leave.', createdAt: '2025-08-10',
    },
    {
      id: 'lv-h2-25', tenantId: 't-harbor', employeeId: 'emp-h2', employeeName: 'Devon Brooks',
      type: 'Paid Time Off', startDate: '2025-08-04', endDate: '2025-08-18', days: 15,
      paid: true, status: 'Approved', reason: '2025 annual vacation total.', createdAt: '2025-07-12',
    },
    {
      id: 'lv-h3-25', tenantId: 't-harbor', employeeId: 'emp-h3', employeeName: 'Nadia Okafor',
      type: 'Paid Time Off', startDate: '2025-07-14', endDate: '2025-07-26', days: 13,
      paid: true, status: 'Approved', reason: '2025 summer travel.', createdAt: '2025-06-20',
    },
    {
      id: 'lv-h7-25', tenantId: 't-harbor', employeeId: 'emp-h7', employeeName: 'Hana Takahashi',
      type: 'Paid Time Off', startDate: '2025-10-06', endDate: '2025-10-16', days: 11,
      paid: true, status: 'Approved', reason: '2025 family visit.', createdAt: '2025-09-14',
    },
    {
      id: 'lv-h9-25', tenantId: 't-harbor', employeeId: 'emp-h9', employeeName: 'Tessa Lindholm',
      type: 'Paid Time Off', startDate: '2025-06-02', endDate: '2025-06-19', days: 18,
      paid: true, status: 'Approved', reason: 'Used full 2025 allowance.', createdAt: '2025-05-10',
    },

    // Kite & Compass Studio
    {
      id: 'lv-4', tenantId: 't-kite', employeeId: 'emp-k3', employeeName: 'Gabe Torres',
      type: 'Paid Time Off', startDate: '2026-12-28', endDate: '2026-12-30', days: 3,
      paid: true, status: 'Pending', reason: 'Year-end studio rest days.', createdAt: '2026-12-15',
    },
    {
      id: 'lv-k2-26', tenantId: 't-kite', employeeId: 'emp-k2', employeeName: 'Mina Kwon',
      type: 'Holiday Pay', startDate: '2026-11-26', endDate: '2026-11-27', days: 2,
      paid: true, status: 'Approved', reason: 'Thanksgiving studio break.', createdAt: '2026-11-10',
    },
    {
      id: 'lv-k1-25', tenantId: 't-kite', employeeId: 'emp-k1', employeeName: 'Omar Farah',
      type: 'Paid Time Off', startDate: '2025-08-11', endDate: '2025-08-22', days: 12,
      paid: true, status: 'Approved', reason: '2025 summer studio closure.', createdAt: '2025-07-15',
    },

    // Verbena Bakery Co.
    {
      id: 'lv-5', tenantId: 't-verbena', employeeId: 'emp-v4', employeeName: 'Aisha Mensah',
      type: 'Holiday Pay', startDate: '2026-12-25', endDate: '2026-12-25', days: 1,
      paid: true, status: 'Approved', reason: 'Christmas Day holiday pay.', createdAt: '2026-12-08',
    },
    {
      id: 'lv-v2-26', tenantId: 't-verbena', employeeId: 'emp-v2', employeeName: 'Priya Nair',
      type: 'Paid Time Off', startDate: '2026-09-07', endDate: '2026-09-10', days: 4,
      paid: true, status: 'Approved', reason: 'Labor Day week off.', createdAt: '2026-08-18',
    },
  ];

  const invoices = [
    { id: 'inv-h-1', tenantId: 't-harbor', number: 'INV-2026-1204', planName: 'Growth', amount: 69, status: 'Paid', date: '2026-12-05', period: 'Dec 2026' },
    { id: 'inv-h-2', tenantId: 't-harbor', number: 'INV-2026-1104', planName: 'Growth', amount: 69, status: 'Paid', date: '2026-11-05', period: 'Nov 2026' },
    { id: 'inv-h-3', tenantId: 't-harbor', number: 'INV-2026-1004', planName: 'Growth', amount: 69, status: 'Paid', date: '2026-10-05', period: 'Oct 2026' },
    { id: 'inv-k-1', tenantId: 't-kite', number: 'INV-2026-1212', planName: 'Starter', amount: 29, status: 'Paid', date: '2026-12-12', period: 'Dec 2026' },
    { id: 'inv-k-2', tenantId: 't-kite', number: 'INV-2026-1112', planName: 'Starter', amount: 29, status: 'Paid', date: '2026-11-12', period: 'Nov 2026' },
    { id: 'inv-v-1', tenantId: 't-verbena', number: 'INV-2026-1201', planName: 'Scale', amount: 129, status: 'Paid', date: '2026-12-01', period: 'Dec 2026' },
    { id: 'inv-v-2', tenantId: 't-verbena', number: 'INV-2026-1101', planName: 'Scale', amount: 129, status: 'Paid', date: '2026-11-01', period: 'Nov 2026' },
  ];

  const auditLog = [
    { id: 'aud-1', tenantId: 't-harbor', actor: 'Devon Brooks', action: 'Saved draft payroll PR-2026-25 (10 employees)', timestamp: '2026-12-18 14:22' },
    { id: 'aud-2', tenantId: 't-verbena', actor: 'Priya Nair', action: 'Processed weekly payroll PR-2026-50', timestamp: '2026-12-18 11:05' },
    { id: 'aud-3', tenantId: 't-harbor', actor: 'Sam Patel', action: 'Submitted 2-day holiday pay request', timestamp: '2026-12-14 09:40' },
    { id: 'aud-4', tenantId: 't-harbor', actor: 'Elena Rostova', action: 'Approved and paid payroll PR-2026-24', timestamp: '2026-12-04 16:15' },
    { id: 'aud-5', tenantId: 't-kite', actor: 'Omar Farah', action: 'Processed monthly payroll PR-2026-11', timestamp: '2026-11-30 17:02' },
  ];

  return { tenants, users, employees, payrollRuns, leaveRequests, invoices, auditLog };
}
