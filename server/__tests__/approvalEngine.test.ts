import { evaluateApproval } from '../services/approvalEngine';

type Log = { approverId: string; action: 'approved' | 'rejected' | 'submitted'; createdAt?: Date };

describe('approvalEngine.evaluateApproval', () => {
  it('unanimous: all approvers must approve', async () => {
    const expense: any = { id: 'e1' };
    const rule: any = { sequence: [{ approverIds: ['a1', 'a2'], rule: null }], currentStep: 0 };
    const logs: any[] = [
      { approverId: 'a1', action: 'approved' },
      { approverId: 'a2', action: 'approved' },
    ];
    const res = await evaluateApproval(expense, rule, logs as any);
    expect(res.approved).toBe(true);
  });

  it('percentage: threshold check', async () => {
    const expense: any = { id: 'e2' };
    const rule: any = { sequence: [{ approverIds: ['b1', 'b2', 'b3'], rule: { type: 'percentage', threshold: 67 } }], currentStep: 0 };
    const logs: any[] = [
      { approverId: 'b1', action: 'approved' },
      { approverId: 'b2', action: 'approved' },
    ];
    const res = await evaluateApproval(expense, rule, logs as any);
    expect(res.approved).toBe(true);
  });

  it('specific: specific approver required', async () => {
    const expense: any = { id: 'e3' };
    const rule: any = { sequence: [{ approverIds: ['c1', 'c2'], rule: { type: 'specific', specificApproverId: 'c2' } }], currentStep: 0 };
    const logs: any[] = [
      { approverId: 'c1', action: 'approved' },
      { approverId: 'c2', action: 'approved' },
    ];
    const res = await evaluateApproval(expense, rule, logs as any);
    expect(res.approved).toBe(true);
  });

  it('hybrid: threshold OR specific approver', async () => {
    const expense: any = { id: 'e4' };
    const rule: any = { sequence: [{ approverIds: ['d1', 'd2', 'd3'], rule: { type: 'hybrid', threshold: 50, specificApproverId: 'd3' } }], currentStep: 0 };
    const logs: any[] = [
      { approverId: 'd1', action: 'approved' },
    ];
    // Not enough by percentage, but specific not approved
    const res1 = await evaluateApproval(expense, rule, logs as any);
    expect(res1.approved).toBe(false);

    // now specific approver approves
    const logs2 = [...logs, { approverId: 'd3', action: 'approved' }];
    const res2 = await evaluateApproval(expense, rule, logs2 as any);
    expect(res2.approved).toBe(true);
  });
});
