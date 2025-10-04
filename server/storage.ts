import "dotenv/config";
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
// Postgres (Drizzle) removed; Mongo is preferred, fallback to in-memory
import mongoose, { Schema, type Model } from "mongoose";

export interface IStorage {
  // Company operations
  getCompany(id: string): Promise<Company | undefined>;
  getCompanies(): Promise<Company[]>;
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

  async getCompanies(): Promise<Company[]> {
    return Array.from(this.companies.values());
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
      paymentBankName: (insertUser as any).paymentBankName ?? null,
      paymentAccountNumber: (insertUser as any).paymentAccountNumber ?? null,
      paymentIFSCOrSWIFT: (insertUser as any).paymentIFSCOrSWIFT ?? null,
      paymentUPI: (insertUser as any).paymentUPI ?? null,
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
        const step = rule.sequence[rule.currentStep];
        if (step && Array.isArray((step as any).approverIds)) {
          const ids: string[] = (step as any).approverIds;
          if (ids.includes(approverId)) {
            approverExpenses.push(expense);
          }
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
      // clone the sequence (array of step objects) if present
      sequence: insertRule.sequence ? JSON.parse(JSON.stringify(insertRule.sequence)) : null,
      currentStep: 0,
      createdAt: new Date(),
    } as any;
    this.approvalRules.set(id, rule);
    return rule;
  }

  async updateApprovalRule(id: string, updates: Partial<ApprovalRule>): Promise<ApprovalRule | undefined> {
    const rule = this.approvalRules.get(id);
    if (!rule) return undefined;
    const updated = { ...rule, ...updates } as ApprovalRule;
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

// Drizzle (Postgres) implementation
// Drizzle (Postgres) implementation removed

// Note: final `storage` export is defined at the bottom (Mongo > Postgres > Mem)

// MongoDB (Mongoose) implementation
type WithId<T> = T & { _id: string };

function withId<T extends { id: string }>(doc: any): T | undefined {
  if (!doc) return undefined;
  const obj = doc.toObject ? doc.toObject() : doc;
  return { ...obj, id: obj.id || obj._id } as T;
}

export class MongoStorage implements IStorage {
  private Company: Model<any>;
  private User: Model<any>;
  private Expense: Model<any>;
  private ApprovalRule: Model<any>;
  private ApprovalLog: Model<any>;

  constructor(mongoUri: string) {
    if (!mongoose.connection.readyState) {
      mongoose.set('strictQuery', true);
      mongoose.connect(mongoUri, { dbName: process.env.MONGODB_DB || 'expesmane' }).catch((e: any) => {
        console.error('Mongo connection error', e);
        process.exit(1);
      });
    }

    const companySchema = new Schema({
      _id: { type: String },
      id: { type: String },
      name: String,
      country: String,
      baseCurrency: String,
      createdAt: { type: Date, default: () => new Date() },
    }, { versionKey: false });

    const userSchema = new Schema({
      _id: { type: String },
      id: { type: String },
      companyId: String,
      email: { type: String, index: true, unique: true },
      password: String,
      name: String,
      role: String,
      managerId: { type: String, default: null },
      avatar: { type: String, default: null },
      paymentBankName: { type: String, default: null },
      paymentAccountNumber: { type: String, default: null },
      paymentIFSCOrSWIFT: { type: String, default: null },
      paymentUPI: { type: String, default: null },
      createdAt: { type: Date, default: () => new Date() },
    }, { versionKey: false });

    const expenseSchema = new Schema({
      _id: { type: String },
      id: { type: String },
      userId: String,
      companyId: String,
      subject: String,
      description: { type: String, default: null },
      amount: String,
      currency: String,
      category: String,
      date: Date,
      status: { type: String, default: 'draft' },
      receiptUrl: { type: String, default: null },
      receiptName: { type: String, default: null },
      isManagerApprover: { type: Boolean, default: false },
      createdAt: { type: Date, default: () => new Date() },
      updatedAt: { type: Date, default: () => new Date() },
    }, { versionKey: false });

    const approvalRuleSchema = new Schema({
      _id: { type: String },
      id: { type: String },
      expenseId: String,
      // sequence is an array of step objects: { approverIds: [String], rule: Mixed }
      sequence: { type: [{ approverIds: [String], rule: Schema.Types.Mixed }], default: null },
      currentStep: { type: Number, default: 0 },
      createdAt: { type: Date, default: () => new Date() },
    }, { versionKey: false });

    const approvalLogSchema = new Schema({
      _id: { type: String },
      id: { type: String },
      expenseId: String,
      approverId: String,
      action: String,
      comment: { type: String, default: null },
      createdAt: { type: Date, default: () => new Date() },
    }, { versionKey: false });

    this.Company = mongoose.models.Company || mongoose.model('Company', companySchema);
    this.User = mongoose.models.User || mongoose.model('User', userSchema);
    this.Expense = mongoose.models.Expense || mongoose.model('Expense', expenseSchema);
    this.ApprovalRule = mongoose.models.ApprovalRule || mongoose.model('ApprovalRule', approvalRuleSchema);
    this.ApprovalLog = mongoose.models.ApprovalLog || mongoose.model('ApprovalLog', approvalLogSchema);
  }

  // Company operations
  async getCompany(id: string): Promise<Company | undefined> {
    return withId<Company>(await this.Company.findById(id));
  }
  async getCompanies(): Promise<Company[]> {
  const rows = await this.Company.find();
  return rows.map((r: any) => withId<Company>(r)!)
  }
  async createCompany(insertCompany: InsertCompany): Promise<Company> {
    const id = randomUUID();
    const row = await this.Company.create({ _id: id, id, ...insertCompany, createdAt: new Date() });
    return withId<Company>(row)!;
  }

  // User operations
  async getUser(id: string): Promise<User | undefined> {
    return withId<User>(await this.User.findById(id));
  }
  async getUserByEmail(email: string): Promise<User | undefined> {
    return withId<User>(await this.User.findOne({ email }));
  }
  async getUsersByCompany(companyId: string): Promise<User[]> {
  const rows = await this.User.find({ companyId });
  return rows.map((r: any) => withId<User>(r)!);
  }
  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const row = await this.User.create({ _id: id, id, ...insertUser, createdAt: new Date() });
    return withId<User>(row)!;
  }
  async updateUserRole(id: string, role: string): Promise<User | undefined> {
    const row = await this.User.findByIdAndUpdate(id, { role }, { new: true });
    return withId<User>(row!);
  }

  // Expense operations
  async getExpense(id: string): Promise<Expense | undefined> {
    return withId<Expense>(await this.Expense.findById(id));
  }
  async getExpensesByUser(userId: string): Promise<Expense[]> {
  const rows = await this.Expense.find({ userId }).sort({ createdAt: -1 });
  return rows.map((r: any) => withId<Expense>(r)!);
  }
  async getExpensesByCompany(companyId: string): Promise<Expense[]> {
  const rows = await this.Expense.find({ companyId }).sort({ createdAt: -1 });
  return rows.map((r: any) => withId<Expense>(r)!);
  }
  async getPendingApprovals(approverId: string): Promise<Expense[]> {
    const rows = await this.Expense.find({ status: 'pending' }).sort({ createdAt: -1 });
    const result: Expense[] = [];
    for (const r of rows) {
      const exp = withId<Expense>(r)!;
      const rule = await this.getApprovalRule(exp.id);
      if (rule && rule.sequence && rule.currentStep !== null && rule.currentStep !== undefined) {
        const step = rule.sequence[rule.currentStep] as any | undefined;
        if (step && Array.isArray(step.approverIds) && step.approverIds.includes(approverId)) {
          result.push(exp);
        }
      }
    }
    return result;
  }
  async createExpense(insertExpense: InsertExpense): Promise<Expense> {
    const id = randomUUID();
    const now = new Date();
    const row = await this.Expense.create({ _id: id, id, ...insertExpense, status: 'draft', createdAt: now, updatedAt: now });
    return withId<Expense>(row)!;
  }
  async updateExpenseStatus(id: string, status: string): Promise<Expense | undefined> {
    const row = await this.Expense.findByIdAndUpdate(id, { status, updatedAt: new Date() }, { new: true });
    return withId<Expense>(row!);
  }
  async updateExpense(id: string, updates: Partial<Expense>): Promise<Expense | undefined> {
    const row = await this.Expense.findByIdAndUpdate(id, { ...updates, updatedAt: new Date() }, { new: true });
    return withId<Expense>(row!);
  }

  // Approval Rule
  async getApprovalRule(expenseId: string): Promise<ApprovalRule | undefined> {
    const row = await this.ApprovalRule.findOne({ expenseId });
    return withId<ApprovalRule>(row!);
  }
  async createApprovalRule(insertRule: InsertApprovalRule): Promise<ApprovalRule> {
    const id = randomUUID();
    const seq = insertRule.sequence ? JSON.parse(JSON.stringify(insertRule.sequence)) : null;
    const row = await this.ApprovalRule.create({ _id: id, id, ...insertRule, sequence: seq, currentStep: 0, createdAt: new Date() });
    return withId<ApprovalRule>(row)!;
  }
  async updateApprovalRule(id: string, updates: Partial<ApprovalRule>): Promise<ApprovalRule | undefined> {
    const patch: any = { ...updates };
    if (updates.sequence) patch.sequence = JSON.parse(JSON.stringify(updates.sequence));
    const row = await this.ApprovalRule.findByIdAndUpdate(id, patch, { new: true });
    return withId<ApprovalRule>(row!);
  }

  // Approval Logs
  async getApprovalLogs(expenseId: string): Promise<ApprovalLog[]> {
  const rows = await this.ApprovalLog.find({ expenseId }).sort({ createdAt: 1 });
  return rows.map((r: any) => withId<ApprovalLog>(r)!);
  }
  async createApprovalLog(insertLog: InsertApprovalLog): Promise<ApprovalLog> {
    const id = randomUUID();
    const row = await this.ApprovalLog.create({ _id: id, id, ...insertLog, createdAt: new Date() });
    return withId<ApprovalLog>(row)!;
  }
}

// prefer Mongo if configured, then Postgres, then in-memory
export const storage: IStorage = process.env.MONGODB_URI
  ? new MongoStorage(process.env.MONGODB_URI)
  : new MemStorage();
