import { storage } from '../storage';
import type { Expense, ApprovalRule, ApprovalLog } from '@shared/schema';

export async function evaluateApproval(
  expense: Expense,
  rule: ApprovalRule,
  logs: ApprovalLog[]
): Promise<{ approved: boolean; message: string }> {
  const currentStep: number | null = typeof rule.currentStep === 'number' ? rule.currentStep : null;
  if (!rule.sequence || currentStep === null) {
    return { approved: false, message: 'No approval sequence configured' };
  }

  const step = rule.sequence[currentStep];
  if (!step) return { approved: false, message: 'No current approval step' };

  const approverIds: string[] = (step as any).approverIds ?? [];
  const stepRule: any = (step as any).rule ?? null;

  // logs relevant to this step
  const stepLogs = logs.filter((l) => approverIds.includes(l.approverId));
  const approvedLogs = stepLogs.filter((l) => l.action === 'approved');

  // default behavior: unanimous approval required
  const ruleType = stepRule?.type || 'unanimous';

  if (ruleType === 'percentage') {
    const threshold = typeof stepRule?.threshold === 'number' ? stepRule.threshold : 100;
    const approvalPercentage = (approvedLogs.length / approverIds.length) * 100;
    if (approvalPercentage >= threshold) {
      return { approved: true, message: `Approved by ${approvalPercentage.toFixed(0)}% of step approvers` };
    }
    return { approved: false, message: `Waiting for ${threshold}% of step approvers` };
  }

  if (ruleType === 'specific') {
    const specific = stepRule?.specificApproverId;
    if (!specific) return { approved: false, message: 'No specific approver configured' };
    const hasSpecific = approvedLogs.some(l => l.approverId === specific);
    return hasSpecific ? { approved: true, message: 'Approved by specific approver' } : { approved: false, message: 'Waiting for specific approver' };
  }

  if (ruleType === 'hybrid') {
    const threshold = typeof stepRule?.threshold === 'number' ? stepRule.threshold : 100;
    const specific = stepRule?.specificApproverId;
    const approvalPercentage = (approvedLogs.length / approverIds.length) * 100;
    const specificApproved = specific ? approvedLogs.some(l => l.approverId === specific) : false;
    if (approvalPercentage >= threshold || specificApproved) {
      return { approved: true, message: 'Step approved by hybrid rule' };
    }
    return { approved: false, message: 'Waiting for hybrid rule conditions' };
  }

  // unanimous
  const allApproved = approverIds.every(aid => approvedLogs.some(l => l.approverId === aid));
  if (allApproved) return { approved: true, message: 'All approvers approved this step' };

  return { approved: false, message: 'Waiting for step approvers' };
}

export async function moveToNextApprover(
  expenseId: string,
  rule: ApprovalRule
): Promise<void> {
  const currentStep: number | null = typeof rule.currentStep === 'number' ? rule.currentStep : null;
  if (rule.sequence && currentStep !== null) {
    const nextStep = currentStep + 1;

    if (nextStep < rule.sequence.length) {
      const ruleRecord = await storage.getApprovalRule(expenseId);
      if (ruleRecord) {
        await storage.updateApprovalRule(ruleRecord.id, {
          currentStep: nextStep,
        });
      }
    }
  }
}

export async function getNextApprover(rule: ApprovalRule): Promise<string | null> {
  const currentStep: number | null = typeof rule.currentStep === 'number' ? rule.currentStep : null;
  if (rule.sequence && currentStep !== null) {
    const nextStep = currentStep + 1;
    if (nextStep < rule.sequence.length) {
      const step = rule.sequence[nextStep] as any;
      if (step && Array.isArray(step.approverIds) && step.approverIds.length > 0) {
        return step.approverIds[0];
      }
    }
  }
  return null;
}
