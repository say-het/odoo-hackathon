import { evaluateApproval } from '../services/approvalEngine';

async function run() {
  let passed = 0;
  let failed = 0;

  const assert = (cond: boolean, msg: string) => {
    if (cond) {
      console.log('PASS:', msg);
      passed++;
    } else {
      console.error('FAIL:', msg);
      failed++;
    }
  };

  // Unanimous
  try {
    const expense: any = { id: 'e1' };
    const rule: any = { sequence: [{ approverIds: ['a1', 'a2'], rule: null }], currentStep: 0 };
    const logs: any[] = [
      { approverId: 'a1', action: 'approved' },
      { approverId: 'a2', action: 'approved' },
    ];
    const res = await evaluateApproval(expense, rule, logs as any);
    assert(res.approved === true, 'unanimous approves when all approved');
  } catch (err) {
    console.error('unanimous test crashed', err);
    failed++;
  }

  // Percentage
  try {
    const expense: any = { id: 'e2' };
    const rule: any = { sequence: [{ approverIds: ['b1', 'b2', 'b3'], rule: { type: 'percentage', threshold: 67 } }], currentStep: 0 };
    const logs: any[] = [
      { approverId: 'b1', action: 'approved' },
      { approverId: 'b2', action: 'approved' },
    ];
  const res = await evaluateApproval(expense, rule, logs as any);
  // 2/3 = 66.666... which is < 67, so should NOT pass
  assert(res.approved === false, 'percentage does not pass when threshold not met');
  } catch (err) {
    console.error('percentage test crashed', err);
    failed++;
  }

  // Specific
  try {
    const expense: any = { id: 'e3' };
    const rule: any = { sequence: [{ approverIds: ['c1', 'c2'], rule: { type: 'specific', specificApproverId: 'c2' } }], currentStep: 0 };
    const logs: any[] = [
      { approverId: 'c1', action: 'approved' },
      { approverId: 'c2', action: 'approved' },
    ];
    const res = await evaluateApproval(expense, rule, logs as any);
    assert(res.approved === true, 'specific passes when specific approver approves');
  } catch (err) {
    console.error('specific test crashed', err);
    failed++;
  }

  // Hybrid
  try {
    const expense: any = { id: 'e4' };
    const rule: any = { sequence: [{ approverIds: ['d1', 'd2', 'd3'], rule: { type: 'hybrid', threshold: 50, specificApproverId: 'd3' } }], currentStep: 0 };
    const logs: any[] = [
      { approverId: 'd1', action: 'approved' },
    ];
    const res1 = await evaluateApproval(expense, rule, logs as any);
    assert(res1.approved === false, 'hybrid not passed when only one approver and no specific');

    const logs2 = [...logs, { approverId: 'd3', action: 'approved' }];
    const res2 = await evaluateApproval(expense, rule, logs2 as any);
    assert(res2.approved === true, 'hybrid passes when specific approver approves');
  } catch (err) {
    console.error('hybrid test crashed', err);
    failed++;
  }

  console.log(`\nTests completed: ${passed} passed, ${failed} failed`);
  if (failed > 0) process.exit(2);
}

run();
