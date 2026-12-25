import assert from 'node:assert/strict';
import { resolveObjectURL } from 'node:buffer';
import { test } from 'node:test';
import { createDraftLineItem, downloadPayrollCsv } from '../src/utils/payrollCalc.js';

test('payroll CSV encodes formula-like employee fields as literal text', async (t) => {
  function lineItem(fullName, designation, department) {
    return createDraftLineItem({
      code: 'EMP-001', fullName, designation, department,
      payType: 'salary', basePay: 12000, taxRate: 0, bankLast4: '1234',
    }, 'monthly');
  }

  let blob;
  const link = { click() { blob = resolveObjectURL(this.href); } };
  globalThis.document = {
    createElement: () => link,
    body: { appendChild() {}, removeChild() {} },
  };
  t.after(() => { delete globalThis.document; });

  const items = [
    lineItem('=1+1', '  +1', '\t@Example'),
    lineItem('-1', '＝1', '\r\nOperations'),
    lineItem('Avery "AJ" Reed', 'Lead, Payroll', undefined),
  ];
  downloadPayrollCsv({ items, payDate: '2026-12-25' }, 'Example Co');

  assert.equal(link.download, 'example-co-payroll-2026-12-25.csv');
  const csv = await blob.text();
  const amounts = '1000.00,0,0.00,0,0.00,0.00,1000.00,0.00,0.00,1000.00,•••• 1234';
  assert.equal(csv.slice(csv.indexOf('\n') + 1), [
    `EMP-001,"'=1+1","'  +1","'\t@Example",${amounts}`,
    `EMP-001,"'-1","'＝1","'\r\nOperations",${amounts}`,
    `EMP-001,"Avery ""AJ"" Reed","Lead, Payroll","",${amounts}`,
  ].join('\n'));
  assert.equal(items[0].employeeName, '=1+1');
});
