import type { Express } from "express";
import { createServer, type Server } from "http";
import express from "express";
import bcrypt from "bcrypt";
import { storage } from "./storage";
import { authenticate, requireRole, generateToken, type AuthRequest } from "./middleware/auth";
import { upload } from "./middleware/upload";
import { convertCurrency, getCountries, getCountryCurrency } from "./services/currencyService";
import { evaluateApproval, moveToNextApprover } from "./services/approvalEngine";
import { insertUserSchema, insertExpenseSchema, insertApprovalRuleSchema, insertApprovalLogSchema } from "@shared/schema";
import ExcelJS from 'exceljs';
import PDFDocument from 'pdfkit';
import path from 'path';
import { resetAndSeedMongo } from './seed';

export async function registerRoutes(app: Express): Promise<Server> {

  // AUTH ROUTES
  app.post("/api/auth/signup", async (req: AuthRequest, res) => {
    try {
      const { email, password, name, country } = req.body;

      const existingUser = await storage.getUserByEmail(email);
      if (existingUser) {
        return res.status(400).json({ error: 'User already exists' });
      }

      const companies = await storage.getCompanies();
      const isFirstCompany = companies.length === 0;

      let companyId: string;
      let role: 'admin' | 'employee' = 'employee';

      if (isFirstCompany) {
        const baseCurrency = await getCountryCurrency(country || 'United States');
        const company = await storage.createCompany({
          name: `${name}'s Company`,
          country: country || 'United States',
          baseCurrency,
        });
        companyId = company.id;
        role = 'admin';
      } else {
        // For now assign everyone to the first company in storage
        companyId = companies[0].id;
      }

      const hashedPassword = await bcrypt.hash(password, 10);
      const user = await storage.createUser({
        email,
        password: hashedPassword,
        name,
        role,
        companyId,
        managerId: null,
        avatar: null,
      });

      const token = generateToken({
        id: user.id,
        email: user.email,
        role: user.role,
        companyId: user.companyId,
      });

      res.json({ token, user: { id: user.id, email: user.email, name: user.name, role: user.role } });
    } catch (error: any) {
      console.error('Signup error:', error);
      res.status(500).json({ error: error.message });
    }
  });

  app.post("/api/auth/login", async (req, res) => {
    try {
      const { email, password } = req.body;

      const user = await storage.getUserByEmail(email);
      if (!user) {
        return res.status(401).json({ error: 'Invalid credentials' });
      }

      const validPassword = await bcrypt.compare(password, user.password);
      if (!validPassword) {
        return res.status(401).json({ error: 'Invalid credentials' });
      }

      const token = generateToken({
        id: user.id,
        email: user.email,
        role: user.role,
        companyId: user.companyId,
      });

      res.json({ token, user: { id: user.id, email: user.email, name: user.name, role: user.role } });
    } catch (error: any) {
      console.error('Login error:', error);
      res.status(500).json({ error: error.message });
    }
  });

  // Company signup: create company and admin user in one call
  app.post("/api/auth/company-signup", async (req: AuthRequest, res) => {
    try {
      const { companyName, country, email, password, name } = req.body;
      if (!companyName || !email || !password || !name) {
        return res.status(400).json({ error: 'Missing parameters' });
      }

      const existingUser = await storage.getUserByEmail(email);
      if (existingUser) {
        return res.status(400).json({ error: 'User already exists' });
      }

      const baseCurrency = await getCountryCurrency(country || 'United States');
      const company = await storage.createCompany({ name: companyName, country: country || 'United States', baseCurrency });

      const hashedPassword = await bcrypt.hash(password, 10);
      const user = await storage.createUser({
        email,
        password: hashedPassword,
        name,
        role: 'admin',
        companyId: company.id,
        managerId: null,
        avatar: null,
      });

      const token = generateToken({ id: user.id, email: user.email, role: user.role, companyId: user.companyId });
      res.json({ token, user: { id: user.id, email: user.email, name: user.name, role: user.role }, company });
    } catch (error: any) {
      console.error('Company signup error:', error);
      res.status(500).json({ error: error.message });
    }
  });

  // USER ROUTES
  app.get("/api/users", authenticate, requireRole('admin'), async (req: AuthRequest, res) => {
    try {
      const users = await storage.getUsersByCompany(req.user!.companyId);
      res.json(users.map(u => ({ id: u.id, email: u.email, name: u.name, role: u.role, avatar: u.avatar })));
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post("/api/users", authenticate, requireRole('admin'), async (req: AuthRequest, res) => {
    try {
      const { email, password, name, role, managerId } = req.body;

      const existingUser = await storage.getUserByEmail(email);
      if (existingUser) {
        return res.status(400).json({ error: 'User already exists' });
      }

      const hashedPassword = await bcrypt.hash(password, 10);
      const user = await storage.createUser({
        email,
        password: hashedPassword,
        name,
        role,
        companyId: req.user!.companyId,
        managerId: managerId || null,
        avatar: null,
      });

      res.json({ id: user.id, email: user.email, name: user.name, role: user.role });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Update user role (admin only)
  app.put("/api/users/:id/role", authenticate, requireRole('admin'), async (req: AuthRequest, res) => {
    try {
      const { role } = req.body as { role: 'admin' | 'manager' | 'employee' };
      const updated = await storage.updateUserRole(req.params.id, role);
      if (!updated) return res.status(404).json({ error: 'User not found' });
      res.json({ id: updated.id, email: updated.email, name: updated.name, role: updated.role });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // Admin: create approval rule (simple CRUD helper)
  app.post('/api/approval-rules', authenticate, requireRole('admin'), async (req: AuthRequest, res) => {
    try {
      const { expenseId, sequence, currentStep } = req.body;
      if (!sequence || !Array.isArray(sequence)) return res.status(400).json({ error: 'Invalid sequence' });

      const rule = await storage.createApprovalRule({ expenseId: expenseId || null, sequence, currentStep: typeof currentStep === 'number' ? currentStep : 0 } as any);
      res.json(rule);
    } catch (error: any) {
      console.error('Create approval rule error:', error);
      res.status(500).json({ error: error.message });
    }
  });

  // EXPENSE ROUTES
  app.post("/api/expenses", authenticate, upload.single('receipt'), async (req: AuthRequest, res) => {
    try {
      const data = insertExpenseSchema.parse({
        userId: req.user!.id,
        companyId: req.user!.companyId,
        subject: req.body.subject,
        description: req.body.description,
        amount: req.body.amount,
        currency: req.body.currency,
        category: req.body.category,
        date: new Date(req.body.date),
        receiptUrl: req.file ? `/uploads/receipts/${req.file.filename}` : null,
        receiptName: req.file ? req.file.originalname : null,
        isManagerApprover: req.body.isManagerApprover === 'true',
      });

      const expense = await storage.createExpense(data);
      res.json(expense);
    } catch (error: any) {
      console.error('Create expense error:', error);
      res.status(500).json({ error: error.message });
    }
  });

  app.get("/api/expenses/me", authenticate, async (req: AuthRequest, res) => {
    try {
      const expenses = await storage.getExpensesByUser(req.user!.id);
      res.json(expenses);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.get("/api/expenses/company", authenticate, requireRole('admin'), async (req: AuthRequest, res) => {
    try {
      const expenses = await storage.getExpensesByCompany(req.user!.companyId);
      const enrichedExpenses = await Promise.all(expenses.map(async (expense) => {
        const user = await storage.getUser(expense.userId);
        return {
          ...expense,
          userName: user?.name,
          userEmail: user?.email,
        };
      }));
      res.json(enrichedExpenses);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.get("/api/expenses/:id", authenticate, async (req: AuthRequest, res) => {
    try {
      const expense = await storage.getExpense(req.params.id);
      if (!expense) {
        return res.status(404).json({ error: 'Expense not found' });
      }

      const logs = await storage.getApprovalLogs(expense.id);
      const rule = await storage.getApprovalRule(expense.id);

      res.json({ expense, logs, rule });
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.post("/api/expenses/:id/submit", authenticate, async (req: AuthRequest, res) => {
    try {
      const expense = await storage.getExpense(req.params.id);
      if (!expense || expense.userId !== req.user!.id) {
        return res.status(404).json({ error: 'Expense not found' });
      }

      const user = await storage.getUser(req.user!.id);
      // Build multi-step approval sequence: step objects with approverIds and optional rule
      const sequenceSteps: Array<any> = [];
      const allUsers = await storage.getUsersByCompany(req.user!.companyId);

      // Step 1: assigned manager (if present and manager approval requested)
      if (expense.isManagerApprover && user?.managerId) {
        sequenceSteps.push({ approverIds: [user.managerId], rule: null });
      }

      // Step 2: other managers in company (could represent finance managers)
      const managers = allUsers.filter(u => u.role === 'manager' && u.id !== user?.managerId);
      if (managers.length > 0) {
        sequenceSteps.push({ approverIds: managers.map(m => m.id), rule: null });
      }

      // Step 3: admins / directors
      const admins = allUsers.filter(u => u.role === 'admin');
      if (admins.length > 0) {
        sequenceSteps.push({ approverIds: admins.map(a => a.id), rule: null });
      }

      const rule = await storage.createApprovalRule({
        expenseId: expense.id,
        sequence: sequenceSteps,
        currentStep: 0,
      } as any);

      await storage.updateExpenseStatus(expense.id, 'pending');

      await storage.createApprovalLog({
        expenseId: expense.id,
        approverId: req.user!.id,
        action: 'submitted',
        comment: null,
      });

      res.json({ success: true, rule });
    } catch (error: any) {
      console.error('Submit expense error:', error);
      res.status(500).json({ error: error.message });
    }
  });

  // APPROVAL ROUTES
  app.get("/api/approvals/pending", authenticate, requireRole('manager', 'admin'), async (req: AuthRequest, res) => {
    try {
      let expenses;
      if (req.user!.role === 'admin') {
        // Admin sees all pending expenses across all companies for full visibility
        const companies = await storage.getCompanies();
        const allCompanyExpenses = await Promise.all(companies.map(c => storage.getExpensesByCompany(c.id)));
        expenses = allCompanyExpenses.flat().filter(e => e.status === 'pending');
      } else {
        expenses = await storage.getPendingApprovals(req.user!.id);
      }

      const enrichedExpenses = await Promise.all(expenses.map(async (expense) => {
        const user = await storage.getUser(expense.userId);
        const company = await storage.getCompany(expense.companyId);
        const rule = await storage.getApprovalRule(expense.id);
        const logs = await storage.getApprovalLogs(expense.id);

        let convertedAmount = parseFloat(expense.amount);
        let conversionRate = 1;

        if (company && expense.currency !== company.baseCurrency) {
          const conversion = await convertCurrency(
            expense.currency,
            company.baseCurrency,
            parseFloat(expense.amount)
          );
          convertedAmount = conversion.converted;
          conversionRate = conversion.rate;
        }

        // enrich approval rule steps with approver details
        let enrichedRule = rule as any;
        if (rule && rule.sequence) {
          const seq = [] as any[];
          for (const step of rule.sequence) {
            const approverDetails = [] as any[];
            for (const id of (step as any).approverIds ?? []) {
              const u = await storage.getUser(id);
              approverDetails.push({ id, name: u?.name, email: u?.email });
            }
            seq.push({ ...step, approvers: approverDetails });
          }
          enrichedRule = { ...rule, sequence: seq } as any;
        }

        return {
          ...expense,
          owner: { name: user?.name, email: user?.email },
          companyCurrency: company?.baseCurrency,
          convertedAmount,
          conversionRate,
          approvalChain: enrichedRule,
          approvalLogs: logs,
        };
      }));

      res.json(enrichedExpenses);
    } catch (error: any) {
      console.error('Get pending approvals error:', error);
      res.status(500).json({ error: error.message });
    }
  });

  // Manager - get approval details for a specific expense
  app.get("/api/approvals/:id", authenticate, requireRole('manager', 'admin'), async (req: AuthRequest, res) => {
    try {
      const expense = await storage.getExpense(req.params.id);
      if (!expense) return res.status(404).json({ error: 'Expense not found' });

      const user = await storage.getUser(expense.userId);
      const company = await storage.getCompany(expense.companyId);
      const rule = await storage.getApprovalRule(expense.id);
      const logs = await storage.getApprovalLogs(expense.id);

      let enrichedRule = rule as any;
      if (rule && rule.sequence) {
        const seq = [] as any[];
        for (const step of rule.sequence) {
          const approverDetails = [] as any[];
          for (const id of (step as any).approverIds ?? []) {
            const u = await storage.getUser(id);
            approverDetails.push({ id, name: u?.name, email: u?.email });
          }
          seq.push({ ...step, approvers: approverDetails });
        }
        enrichedRule = { ...rule, sequence: seq } as any;
      }

      let convertedAmount = parseFloat(expense.amount);
      let conversionRate = 1;
      if (company && expense.currency !== company.baseCurrency) {
        const conversion = await convertCurrency(expense.currency, company.baseCurrency, parseFloat(expense.amount));
        convertedAmount = conversion.converted;
        conversionRate = conversion.rate;
      }

      res.json({
        expense,
        owner: { id: user?.id, name: user?.name, email: user?.email },
        companyCurrency: company?.baseCurrency,
        convertedAmount,
        conversionRate,
        approvalChain: enrichedRule,
        approvalLogs: logs,
      });
    } catch (error: any) {
      console.error('Get approval detail error:', error);
      res.status(500).json({ error: error.message });
    }
  });

  // Manager - escalate an approval to another approver/admin
  app.post("/api/approvals/:id/escalate", authenticate, requireRole('manager', 'admin'), async (req: AuthRequest, res) => {
    try {
      const { reason, assignTo } = req.body as { reason: string; assignTo?: string };
      const expense = await storage.getExpense(req.params.id);
      if (!expense) return res.status(404).json({ error: 'Expense not found' });

      let rule = await storage.getApprovalRule(expense.id);
      if (!rule) {
        rule = await storage.createApprovalRule({
          expenseId: expense.id,
          sequence: [],
        } as any);
      }

      let targetApproverId = assignTo || '';
      if (!targetApproverId) {
        // pick an admin in the same company
        const users = await storage.getUsersByCompany(expense.companyId);
        const admin = users.find(u => u.role === 'admin');
        if (!admin) return res.status(400).json({ error: 'No admin available to escalate' });
        targetApproverId = admin.id;
      }

      const updatedSequence = rule.sequence ? [...rule.sequence] : [];
      // append a new step with the target approver
      updatedSequence.push({ approverIds: [targetApproverId], rule: null });

      await storage.updateApprovalRule(rule.id, { sequence: updatedSequence });

      await storage.createApprovalLog({
        expenseId: expense.id,
        approverId: req.user!.id,
        action: 'commented',
        comment: `Escalated: ${reason}`,
      });

      const updatedLogs = await storage.getApprovalLogs(expense.id);
      res.json({ success: true, rule: { ...rule, sequence: updatedSequence }, logs: updatedLogs });
    } catch (error: any) {
      console.error('Escalate error:', error);
      res.status(500).json({ error: error.message });
    }
  });

  // Manager - undo last decision within a short time window (5 minutes)
  app.post("/api/approvals/:id/undo", authenticate, requireRole('manager', 'admin'), async (req: AuthRequest, res) => {
    try {
      const expense = await storage.getExpense(req.params.id);
      if (!expense) return res.status(404).json({ error: 'Expense not found' });

      const logs = await storage.getApprovalLogs(expense.id);
      const last = logs[logs.length - 1];
      if (!last) return res.status(400).json({ error: 'Nothing to undo' });

      const fiveMin = 5 * 60 * 1000;
      if (Date.now() - last.createdAt.getTime() > fiveMin) {
        return res.status(400).json({ error: 'Undo window has expired' });
      }
      if (last.approverId !== req.user!.id) {
        return res.status(403).json({ error: 'Only the actor can undo the last action' });
      }

      // naive undo by reverting expense status if necessary and removing last log
      const remaining = logs.slice(0, -1);
      // recompute status
      if (expense.status === 'approved' || expense.status === 'rejected') {
        await storage.updateExpenseStatus(expense.id, 'pending');
      }

      // There is no delete API in storage; recreate log state by ignoring last in response
      res.json({ success: true, undone: last, logs: remaining });
    } catch (error: any) {
      console.error('Undo error:', error);
      res.status(500).json({ error: error.message });
    }
  });
  app.post("/api/expenses/:id/approve", authenticate, requireRole('manager', 'admin'), async (req: AuthRequest, res) => {
    try {
      const { comment } = req.body;
      const expense = await storage.getExpense(req.params.id);

      if (!expense) {
        return res.status(404).json({ error: 'Expense not found' });
      }

      const rule = await storage.getApprovalRule(expense.id);
      if (!rule) {
        return res.status(400).json({ error: 'No approval rule found' });
      }

      if (req.user!.role !== 'admin') {
        if (rule.sequence && typeof rule.currentStep === 'number' && rule.currentStep >= 0 && rule.currentStep < rule.sequence.length) {
          const step = rule.sequence[rule.currentStep];
          const approverIds = (step as any)?.approverIds ?? [];
          if (!approverIds.includes(req.user!.id)) {
            return res.status(403).json({ error: 'Not your turn to approve' });
          }
        }
      }

      await storage.createApprovalLog({
        expenseId: expense.id,
        approverId: req.user!.id,
        action: 'approved',
        comment: comment || null,
      });

      const logs = await storage.getApprovalLogs(expense.id);
      let evaluation;
      if (req.user!.role === 'admin') {
        // Admin override: mark approved immediately
        await storage.updateExpenseStatus(expense.id, 'approved');
        evaluation = { approved: true, reason: 'admin_override' } as any;
      } else {
        evaluation = await evaluateApproval(expense, rule, logs);
        if (evaluation.approved) {
          // If this was the final step, mark expense approved; otherwise advance to next step
          if (typeof rule.currentStep === 'number' && rule.sequence && rule.currentStep >= 0) {
            const isLast = rule.currentStep >= rule.sequence.length - 1;
            if (isLast) {
              await storage.updateExpenseStatus(expense.id, 'approved');
            } else {
              // advance to next step
              await storage.updateApprovalRule(rule.id, { currentStep: rule.currentStep + 1 });
            }
          }
        } else {
          // Not enough approvals for this step yet; keep pending and wait for more approvers
        }
      }

      const updatedExpense = await storage.getExpense(expense.id);
      res.json({ expense: updatedExpense, evaluation });
    } catch (error: any) {
      console.error('Approve expense error:', error);
      res.status(500).json({ error: error.message });
    }
  });

  app.post("/api/expenses/:id/reject", authenticate, requireRole('manager', 'admin'), async (req: AuthRequest, res) => {
    try {
      const { comment } = req.body;
      const expense = await storage.getExpense(req.params.id);

      if (!expense) {
        return res.status(404).json({ error: 'Expense not found' });
      }

      await storage.createApprovalLog({
        expenseId: expense.id,
        approverId: req.user!.id,
        action: 'rejected',
        comment: comment || null,
      });
      // Admin can reject regardless of step; managers normally only at their turn, but
      // for simplicity we allow reject at any time for both roles to unblock workflows.
      await storage.updateExpenseStatus(expense.id, 'rejected');

      const updatedExpense = await storage.getExpense(expense.id);
      res.json({ expense: updatedExpense });
    } catch (error: any) {
      console.error('Reject expense error:', error);
      res.status(500).json({ error: error.message });
    }
  });

  // Admin override endpoint
  app.put('/api/expenses/:id/override', authenticate, requireRole('admin'), async (req: AuthRequest, res) => {
    try {
      const { status, comment } = req.body as { status: 'approved' | 'rejected' | 'pending'; comment?: string };
      const expense = await storage.getExpense(req.params.id);
      if (!expense) return res.status(404).json({ error: 'Expense not found' });

      if (!['approved', 'rejected', 'pending'].includes(status)) return res.status(400).json({ error: 'Invalid status' });

      await storage.updateExpenseStatus(expense.id, status);
      await storage.createApprovalLog({ expenseId: expense.id, approverId: req.user!.id, action: 'admin_override', comment: comment || null });

      const updated = await storage.getExpense(expense.id);
      res.json({ success: true, expense: updated });
    } catch (error: any) {
      console.error('Override error:', error);
      res.status(500).json({ error: error.message });
    }
  });

  // UTILITY ROUTES
  app.get("/api/convert", async (req, res) => {
    try {
      const { from, to, amount } = req.query;

      if (!from || !to || !amount) {
        return res.status(400).json({ error: 'Missing parameters' });
      }

      const result = await convertCurrency(
        from as string,
        to as string,
        parseFloat(amount as string)
      );

      res.json(result);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  app.get("/api/countries", async (req, res) => {
    try {
      const countries = await getCountries();
      res.json(countries);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  // EXPORT ROUTES
  app.get("/api/export/expenses/excel", authenticate, requireRole('admin'), async (req: AuthRequest, res) => {
    try {
      const expenses = await storage.getExpensesByCompany(req.user!.companyId);
      const company = await storage.getCompany(req.user!.companyId);

      const workbook = new ExcelJS.Workbook();
      const worksheet = workbook.addWorksheet('Expenses');

      worksheet.columns = [
        { header: 'Date', key: 'date', width: 15 },
        { header: 'Employee', key: 'employee', width: 20 },
        { header: 'Email', key: 'email', width: 28 },
        { header: 'Subject', key: 'subject', width: 30 },
        { header: 'Category', key: 'category', width: 15 },
        { header: 'Amount', key: 'amount', width: 15 },
        { header: 'Currency', key: 'currency', width: 10 },
        { header: 'Status', key: 'status', width: 15 },
        { header: 'Bank', key: 'bank', width: 18 },
        { header: 'Account #', key: 'account', width: 18 },
        { header: 'IFSC/SWIFT', key: 'ifsc', width: 15 },
        { header: 'UPI', key: 'upi', width: 20 },
      ];

      for (const expense of expenses) {
        const user = await storage.getUser(expense.userId);
        worksheet.addRow({
          date: expense.date.toISOString().split('T')[0],
          employee: user?.name || 'Unknown',
          email: user?.email || '',
          subject: expense.subject,
          category: expense.category,
          amount: parseFloat(expense.amount),
          currency: expense.currency,
          status: expense.status,
          bank: (user as any)?.paymentBankName || '',
          account: (user as any)?.paymentAccountNumber || '',
          ifsc: (user as any)?.paymentIFSCOrSWIFT || '',
          upi: (user as any)?.paymentUPI || '',
        });
      }

      const totalApproved = expenses.filter(e => e.status === 'approved').length;
      const totalPending = expenses.filter(e => e.status === 'pending').length;
      const totalRejected = expenses.filter(e => e.status === 'rejected').length;

      worksheet.addRow({});
      worksheet.addRow({ date: 'Summary', employee: '', subject: '', category: '', amount: '', currency: '', status: '' });
      worksheet.addRow({ date: 'Total Expenses', employee: expenses.length.toString(), subject: '', category: '', amount: '', currency: '', status: '' });
      worksheet.addRow({ date: 'Approved', employee: totalApproved.toString(), subject: '', category: '', amount: '', currency: '', status: '' });
      worksheet.addRow({ date: 'Pending', employee: totalPending.toString(), subject: '', category: '', amount: '', currency: '', status: '' });
      worksheet.addRow({ date: 'Rejected', employee: totalRejected.toString(), subject: '', category: '', amount: '', currency: '', status: '' });

  const buffer = await workbook.xlsx.writeBuffer();
  const payload = Buffer.isBuffer(buffer) ? buffer : Buffer.from(buffer);

  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', 'attachment; filename=expenses-report.xlsx');
  res.setHeader('Content-Length', payload.length);

  res.send(payload);
    } catch (error: any) {
      console.error('Excel export error:', error);
      res.status(500).json({ error: error.message });
    }
  });

  app.get("/api/export/expenses/:id/pdf", authenticate, async (req: AuthRequest, res) => {
    try {
      const expense = await storage.getExpense(req.params.id);

      if (!expense) {
        return res.status(404).json({ error: 'Expense not found' });
      }

      if (expense.userId !== req.user!.id && req.user!.role !== 'admin') {
        return res.status(403).json({ error: 'Not authorized' });
      }

      const user = await storage.getUser(expense.userId);
      const company = await storage.getCompany(expense.companyId);
      const logs = await storage.getApprovalLogs(expense.id);

      const doc = new PDFDocument();

      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename=expense-${expense.id}.pdf`);

      doc.pipe(res);

      doc.fontSize(20).text('Expense Report', { align: 'center' });
      doc.moveDown();

      doc.fontSize(12);
      doc.text(`Company: ${company?.name || 'N/A'}`);
      doc.text(`Employee: ${user?.name || 'Unknown'}`);
      doc.text(`Email: ${user?.email || 'N/A'}`);
      if (user) {
        const u: any = user;
        if (u.paymentBankName || u.paymentAccountNumber || u.paymentIFSCOrSWIFT || u.paymentUPI) {
          doc.moveDown();
          doc.fontSize(14).text('Payment Details', { underline: true });
          doc.moveDown(0.5);
          doc.fontSize(12);
          if (u.paymentBankName) doc.text(`Bank: ${u.paymentBankName}`);
          if (u.paymentAccountNumber) doc.text(`Account #: ${u.paymentAccountNumber}`);
          if (u.paymentIFSCOrSWIFT) doc.text(`IFSC/SWIFT: ${u.paymentIFSCOrSWIFT}`);
          if (u.paymentUPI) doc.text(`UPI: ${u.paymentUPI}`);
        }
      }
      doc.moveDown();

      doc.fontSize(14).text('Expense Details', { underline: true });
      doc.moveDown(0.5);
      doc.fontSize(12);
      doc.text(`Subject: ${expense.subject}`);
      doc.text(`Category: ${expense.category}`);
      doc.text(`Amount: ${expense.amount} ${expense.currency}`);
      doc.text(`Date: ${expense.date.toISOString().split('T')[0]}`);
      doc.text(`Status: ${expense.status.toUpperCase()}`);

      if (expense.description) {
        doc.moveDown();
        doc.text(`Description: ${expense.description}`);
      }

      if (logs.length > 0) {
        doc.moveDown();
        doc.fontSize(14).text('Approval History', { underline: true });
        doc.moveDown(0.5);
        doc.fontSize(12);

        for (const log of logs) {
          const approver = await storage.getUser(log.approverId);
          doc.text(`${log.createdAt.toISOString().split('T')[0]} - ${log.action.toUpperCase()} by ${approver?.name || 'Unknown'}`);
          if (log.comment) {
            doc.text(`  Comment: ${log.comment}`, { indent: 20 });
          }
        }
      }

      doc.end();
    } catch (error: any) {
      console.error('PDF export error:', error);
      res.status(500).json({ error: error.message });
    }
  });

  // Aggregate PDF for a user's expenses (self or admin)
  app.get("/api/export/users/:id/summary.pdf", authenticate, async (req: AuthRequest, res) => {
    try {
      const targetUserId = req.params.id === 'me' ? req.user!.id : req.params.id;
      if (targetUserId !== req.user!.id && req.user!.role !== 'admin') {
        return res.status(403).json({ error: 'Not authorized' });
      }

      const user = await storage.getUser(targetUserId);
      if (!user) return res.status(404).json({ error: 'User not found' });

      const company = await storage.getCompany(user.companyId);
      const expenses = await storage.getExpensesByUser(targetUserId);

      // Compute aggregates
      const byStatus: Record<string, number> = {};
      const byCategory: Record<string, number> = {};
      const byMonth: Record<string, number> = {};

      for (const e of expenses) {
        const amt = parseFloat(e.amount);
        byStatus[e.status] = (byStatus[e.status] || 0) + amt;
        byCategory[e.category] = (byCategory[e.category] || 0) + amt;
        const ym = `${e.date.getFullYear()}-${String(e.date.getMonth() + 1).padStart(2, '0')}`;
        byMonth[ym] = (byMonth[ym] || 0) + amt;
      }

      const total = expenses.reduce((sum, e) => sum + parseFloat(e.amount), 0);

      const doc = new PDFDocument();
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename=${user.name.replace(/\s+/g, '_')}-summary.pdf`);
      doc.pipe(res);

      doc.fontSize(20).text('Expense Summary', { align: 'center' });
      doc.moveDown();
      doc.fontSize(12);
      doc.text(`User: ${user.name} (${user.email})`);
      doc.text(`Company: ${company?.name || 'N/A'}`);
      doc.text(`Currency: amounts as submitted (mixed).`);
      const u: any = user;
      if (u.paymentBankName || u.paymentAccountNumber || u.paymentIFSCOrSWIFT || u.paymentUPI) {
        doc.moveDown();
        doc.fontSize(14).text('Payment Details', { underline: true });
        doc.moveDown(0.5);
        doc.fontSize(12);
        if (u.paymentBankName) doc.text(`Bank: ${u.paymentBankName}`);
        if (u.paymentAccountNumber) doc.text(`Account #: ${u.paymentAccountNumber}`);
        if (u.paymentIFSCOrSWIFT) doc.text(`IFSC/SWIFT: ${u.paymentIFSCOrSWIFT}`);
        if (u.paymentUPI) doc.text(`UPI: ${u.paymentUPI}`);
      }
      doc.moveDown();

      doc.fontSize(14).text('Totals', { underline: true });
      doc.moveDown(0.5);
      doc.fontSize(12).text(`Total expenses: ${expenses.length}`);
      doc.text(`Total amount (sum of original amounts): ${total.toFixed(2)}`);

      doc.moveDown();
      doc.fontSize(14).text('By Status', { underline: true });
      doc.moveDown(0.5);
      doc.fontSize(12);
      Object.entries(byStatus).forEach(([status, amt]) => {
        doc.text(`${status.toUpperCase()}: ${amt.toFixed(2)}`);
      });

      doc.moveDown();
      doc.fontSize(14).text('By Category', { underline: true });
      doc.moveDown(0.5);
      doc.fontSize(12);
      Object.entries(byCategory).forEach(([cat, amt]) => {
        doc.text(`${cat}: ${amt.toFixed(2)}`);
      });

      doc.moveDown();
      doc.fontSize(14).text('Monthly Trend', { underline: true });
      doc.moveDown(0.5);
      doc.fontSize(12);
      Object.entries(byMonth).sort(([a], [b]) => a.localeCompare(b)).forEach(([ym, amt]) => {
        doc.text(`${ym}: ${amt.toFixed(2)}`);
      });

      doc.end();
    } catch (error: any) {
      console.error('User summary PDF error:', error);
      res.status(500).json({ error: error.message });
    }
  });

  app.use('/uploads', express.static(path.join(process.cwd(), 'uploads')));

  // ADMIN MAINTENANCE: Reset DB and seed 30 users + sample expenses
  app.post('/api/admin/reset-and-seed', authenticate, requireRole('admin'), async (req: AuthRequest, res) => {
    try {
      const result = await resetAndSeedMongo(storage);
      res.json(result);
    } catch (error: any) {
      res.status(500).json({ error: error.message });
    }
  });

  const httpServer = createServer(app);

  return httpServer;
}
