import { 
  type User, 
  type InsertUser,
  type Company,
  type InsertCompany,
  type Expense,
  type InsertExpense,
  type ApprovalRule,
  type InsertApprovalRule,
  type ApprovalLog,
  type InsertApprovalLog,
} from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  // Company operations
  getCompany(id: string): Promise<Company | undefined>;
  createCompany(company: InsertCompany): Promise<Company>;
  
  // User operations
  getUser(id: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  getUsersByCompany(companyId: string): Promise<User[]>;
  createUser(user: InsertUser): Promise<User>;
  updateUserRole(id: string, role: string): Promise<User | undefined>;
  
  // Expense operations
  getExpense(id: string): Promise<Expense | undefined>;
  getExpensesByUser(userId: string): Promise<Expense[]>;
  getExpensesByCompany(companyId: string): Promise<Expense[]>;
  getPendingApprovals(approverId: string): Promise<Expense[]>;
  createExpense(expense: InsertExpense): Promise<Expense>;
  updateExpenseStatus(id: string, status: string): Promise<Expense | undefined>;
  updateExpense(id: string, updates: Partial<Expense>): Promise<Expense | undefined>;
  
  // Approval Rule operations
  getApprovalRule(expenseId: string): Promise<ApprovalRule | undefined>;
  createApprovalRule(rule: InsertApprovalRule): Promise<ApprovalRule>;
  updateApprovalRule(id: string, updates: Partial<ApprovalRule>): Promise<ApprovalRule | undefined>;
  
  // Approval Log operations
  getApprovalLogs(expenseId: string): Promise<ApprovalLog[]>;
  createApprovalLog(log: InsertApprovalLog): Promise<ApprovalLog>;
}

export class MemStorage implements IStorage {
  private companies: Map<string, Company>;
  private users: Map<string, User>;
  private expenses: Map<string, Expense>;
  private approvalRules: Map<string, ApprovalRule>;
  private approvalLogs: Map<string, ApprovalLog>;

  constructor() {
    this.companies = new Map();
    this.users = new Map();
    this.expenses = new Map();
    this.approvalRules = new Map();
    this.approvalLogs = new Map();
  }

  async getCompany(id: string): Promise<Company | undefined> {
    return this.companies.get(id);
  }

  async createCompany(insertCompany: InsertCompany): Promise<Company> {
    const id = randomUUID();
    const company: Company = { 
      ...insertCompany, 
      id,
      createdAt: new Date(),
    };
    this.companies.set(id, company);
    return company;
  }

  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByEmail(email: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.email === email,
    );
  }

  async getUsersByCompany(companyId: string): Promise<User[]> {
    return Array.from(this.users.values()).filter(
      (user) => user.companyId === companyId,
    );
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const user: User = { 
      ...insertUser, 
      id,
      managerId: insertUser.managerId ?? null,
      avatar: insertUser.avatar ?? null,
      createdAt: new Date(),
    };
    this.users.set(id, user);
    return user;
  }

  async updateUserRole(id: string, role: string): Promise<User | undefined> {
    const user = this.users.get(id);
    if (!user) return undefined;
    const updated = { ...user, role };
    this.users.set(id, updated);
    return updated;
  }

  async getExpense(id: string): Promise<Expense | undefined> {
    return this.expenses.get(id);
  }

  async getExpensesByUser(userId: string): Promise<Expense[]> {
    return Array.from(this.expenses.values())
      .filter((expense) => expense.userId === userId)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  async getExpensesByCompany(companyId: string): Promise<Expense[]> {
    return Array.from(this.expenses.values())
      .filter((expense) => expense.companyId === companyId)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  async getPendingApprovals(approverId: string): Promise<Expense[]> {
    const pendingExpenses = Array.from(this.expenses.values())
      .filter((expense) => expense.status === 'pending');
    
    const approverExpenses = [];
    for (const expense of pendingExpenses) {
      const rule = await this.getApprovalRule(expense.id);
      if (rule && rule.sequence && rule.currentStep !== null && rule.currentStep !== undefined) {
        const currentApproverId = rule.sequence[rule.currentStep];
        if (currentApproverId === approverId) {
          approverExpenses.push(expense);
        }
      }
    }
    
    return approverExpenses.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  async createExpense(insertExpense: InsertExpense): Promise<Expense> {
    const id = randomUUID();
    const expense: Expense = { 
      ...insertExpense, 
      id,
      status: 'draft',
      description: insertExpense.description ?? null,
      receiptUrl: insertExpense.receiptUrl ?? null,
      receiptName: insertExpense.receiptName ?? null,
      isManagerApprover: insertExpense.isManagerApprover ?? null,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.expenses.set(id, expense);
    return expense;
  }

  async updateExpenseStatus(id: string, status: string): Promise<Expense | undefined> {
    const expense = this.expenses.get(id);
    if (!expense) return undefined;
    const updated = { ...expense, status, updatedAt: new Date() };
    this.expenses.set(id, updated);
    return updated;
  }

  async updateExpense(id: string, updates: Partial<Expense>): Promise<Expense | undefined> {
    const expense = this.expenses.get(id);
    if (!expense) return undefined;
    const updated = { ...expense, ...updates, updatedAt: new Date() };
    this.expenses.set(id, updated);
    return updated;
  }

  async getApprovalRule(expenseId: string): Promise<ApprovalRule | undefined> {
    return Array.from(this.approvalRules.values()).find(
      (rule) => rule.expenseId === expenseId,
    );
  }

  async createApprovalRule(insertRule: InsertApprovalRule): Promise<ApprovalRule> {
    const id = randomUUID();
    const rule: ApprovalRule = { 
      ...insertRule, 
      id,
      sequence: insertRule.sequence ? [...insertRule.sequence] : null,
      percentageRule: insertRule.percentageRule ?? null,
      specificApproverRule: insertRule.specificApproverRule ?? null,
      currentStep: 0,
      createdAt: new Date(),
    };
    this.approvalRules.set(id, rule);
    return rule;
  }

  async updateApprovalRule(id: string, updates: Partial<ApprovalRule>): Promise<ApprovalRule | undefined> {
    const rule = this.approvalRules.get(id);
    if (!rule) return undefined;
    const updated = { ...rule, ...updates };
    this.approvalRules.set(id, updated);
    return updated;
  }

  async getApprovalLogs(expenseId: string): Promise<ApprovalLog[]> {
    return Array.from(this.approvalLogs.values())
      .filter((log) => log.expenseId === expenseId)
      .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
  }

  async createApprovalLog(insertLog: InsertApprovalLog): Promise<ApprovalLog> {
    const id = randomUUID();
    const log: ApprovalLog = { 
      ...insertLog, 
      id,
      comment: insertLog.comment ?? null,
      createdAt: new Date(),
    };
    this.approvalLogs.set(id, log);
    return log;
  }
}

export const storage = new MemStorage();
