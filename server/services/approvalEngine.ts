import { storage } from '../storage';
import type { Expense, ApprovalRule, ApprovalLog } from '@shared/schema';

export async function evaluateApproval(
  expense: Expense,
  rule: ApprovalRule,
  logs: ApprovalLog[]
): Promise<{ approved: boolean; message: string }> {
  if (rule.specificApproverRule) {
    const hasSpecificApproval = logs.some(
      (log) =>
        log.approverId === rule.specificApproverRule?.userId &&
        log.action === 'approved'
    );
    
    if (hasSpecificApproval) {
      return { approved: true, message: 'Auto-approved by specific approver rule' };
    }
  }

  if (rule.percentageRule && rule.sequence) {
    const totalApprovers = rule.sequence.length;
    const approvedCount = logs.filter((log) => log.action === 'approved').length;
    const approvalPercentage = (approvedCount / totalApprovers) * 100;
    
    if (approvalPercentage >= rule.percentageRule.threshold) {
      return {
        approved: true,
        message: `Approved by ${approvalPercentage.toFixed(0)}% of approvers`,
      };
    }
  }

  if (rule.sequence && rule.currentStep !== null) {
    if (rule.currentStep >= rule.sequence.length - 1) {
      const allApproved = rule.sequence.every((approverId) =>
        logs.some((log) => log.approverId === approverId && log.action === 'approved')
      );
      
      if (allApproved) {
        return { approved: true, message: 'Approved by all sequential approvers' };
      }
    }
  }

  return { approved: false, message: 'Waiting for more approvals' };
}

export async function moveToNextApprover(
  expenseId: string,
  rule: ApprovalRule
): Promise<void> {
  if (rule.sequence && rule.currentStep !== null) {
    const nextStep = rule.currentStep + 1;
    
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
  if (rule.sequence && rule.currentStep !== null) {
    const nextStep = rule.currentStep + 1;
    if (nextStep < rule.sequence.length) {
      return rule.sequence[nextStep];
    }
  }
  return null;
}
