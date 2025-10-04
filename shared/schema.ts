import { z } from "zod";

// Zod-only schemas and TypeScript types

// Company
export const companySchema = z.object({
  id: z.string(),
  name: z.string(),
  country: z.string(),
  baseCurrency: z.string(),
  createdAt: z.date(),
});
export const insertCompanySchema = companySchema.omit({ id: true, createdAt: true });
export type Company = z.infer<typeof companySchema>;
export type InsertCompany = z.infer<typeof insertCompanySchema>;

// User
export const userSchema = z.object({
  id: z.string(),
  companyId: z.string(),
  email: z.string().email(),
  password: z.string(),
  name: z.string(),
  role: z.enum(["admin", "manager", "employee"]).or(z.string()),
  managerId: z.string().nullable(),
  avatar: z.string().nullable(),
  // Payment details for reimbursements (optional)
  paymentBankName: z.string().nullable().optional(),
  paymentAccountNumber: z.string().nullable().optional(),
  paymentIFSCOrSWIFT: z.string().nullable().optional(),
  paymentUPI: z.string().nullable().optional(),
  createdAt: z.date(),
});
export const insertUserSchema = userSchema.omit({ id: true, createdAt: true });
export type User = z.infer<typeof userSchema>;
export type InsertUser = z.infer<typeof insertUserSchema>;

// Expense
export const expenseSchema = z.object({
  id: z.string(),
  userId: z.string(),
  companyId: z.string(),
  subject: z.string(),
  description: z.string().nullable(),
  amount: z.string(), // keep string to match app usage
  currency: z.string(),
  category: z.string(),
  date: z.date(),
  status: z.enum(["draft", "pending", "approved", "rejected"]).or(z.string()),
  receiptUrl: z.string().nullable(),
  receiptName: z.string().nullable(),
  isManagerApprover: z.boolean().nullable(),
  createdAt: z.date(),
  updatedAt: z.date(),
});
export const insertExpenseSchema = expenseSchema.omit({ id: true, createdAt: true, updatedAt: true, status: true });
export type Expense = z.infer<typeof expenseSchema>;
export type InsertExpense = z.infer<typeof insertExpenseSchema>;

// Approval Rule
export const approvalRuleSchema = z.object({
  id: z.string(),
  expenseId: z.string(),
  // sequence is now an array of steps; each step can have multiple approvers and a rule
  sequence: z.array(z.object({
    approverIds: z.array(z.string()),
    rule: z.object({
      type: z.enum(['percentage', 'specific', 'hybrid', 'unanimous']).or(z.string()),
      threshold: z.number().nullable().optional(), // used for percentage
      specificApproverId: z.string().nullable().optional(),
    }).nullable(),
  })).nullable(),
  currentStep: z.number().nullable().optional(),
  createdAt: z.date(),
});
export const insertApprovalRuleSchema = approvalRuleSchema.omit({ id: true, createdAt: true });
export type ApprovalRule = z.infer<typeof approvalRuleSchema>;
export type InsertApprovalRule = z.infer<typeof insertApprovalRuleSchema>;

// Approval Log
export const approvalLogSchema = z.object({
  id: z.string(),
  expenseId: z.string(),
  approverId: z.string(),
  action: z.string(),
  comment: z.string().nullable(),
  createdAt: z.date(),
});
export const insertApprovalLogSchema = approvalLogSchema.omit({ id: true, createdAt: true });
export type ApprovalLog = z.infer<typeof approvalLogSchema>;
export type InsertApprovalLog = z.infer<typeof insertApprovalLogSchema>;
