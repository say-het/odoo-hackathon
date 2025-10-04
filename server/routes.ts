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

export async function registerRoutes(app: Express): Promise<Server> {
  
  // AUTH ROUTES
  app.post("/api/auth/signup", async (req: AuthRequest, res) => {
    try {
      const { email, password, name, country } = req.body;
      
      const existingUser = await storage.getUserByEmail(email);
      if (existingUser) {
        return res.status(400).json({ error: 'User already exists' });
      }
      
      const companies = await storage.getUsersByCompany('');
      const isFirstUser = companies.length === 0;
      
      let companyId: string;
      if (isFirstUser) {
        const baseCurrency = await getCountryCurrency(country || 'United States');
        const company = await storage.createCompany({
          name: `${name}'s Company`,
          country: country || 'United States',
          baseCurrency,
        });
        companyId = company.id;
      } else {
        return res.status(400).json({ error: 'Company already exists. Contact admin to create account.' });
      }
      
      const hashedPassword = await bcrypt.hash(password, 10);
      const user = await storage.createUser({
        email,
        password: hashedPassword,
        name,
        role: isFirstUser ? 'admin' : 'employee',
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
      const approvers: string[] = [];
      
      if (expense.isManagerApprover && user?.managerId) {
        approvers.push(user.managerId);
      }
      
      const allUsers = await storage.getUsersByCompany(req.user!.companyId);
      const managers = allUsers.filter(u => u.role === 'manager' && u.id !== user?.managerId);
      const admins = allUsers.filter(u => u.role === 'admin');
      
      if (managers.length > 0 && !approvers.includes(managers[0].id)) {
        approvers.push(managers[0].id);
      }
      if (admins.length > 0) {
        approvers.push(admins[0].id);
      }
      
      const rule = await storage.createApprovalRule({
        expenseId: expense.id,
        sequence: approvers,
        percentageRule: null,
        specificApproverRule: null,
      });
      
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
      const expenses = await storage.getPendingApprovals(req.user!.id);
      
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
        
        return {
          ...expense,
          owner: { name: user?.name, email: user?.email },
          companyCurrency: company?.baseCurrency,
          convertedAmount,
          conversionRate,
          approvalChain: rule,
          approvalLogs: logs,
        };
      }));
      
      res.json(enrichedExpenses);
    } catch (error: any) {
      console.error('Get pending approvals error:', error);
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
      
      if (rule.sequence && rule.currentStep !== null) {
        const currentApproverId = rule.sequence[rule.currentStep];
        if (currentApproverId !== req.user!.id) {
          return res.status(403).json({ error: 'Not your turn to approve' });
        }
      }
      
      await storage.createApprovalLog({
        expenseId: expense.id,
        approverId: req.user!.id,
        action: 'approved',
        comment: comment || null,
      });
      
      const logs = await storage.getApprovalLogs(expense.id);
      const evaluation = await evaluateApproval(expense, rule, logs);
      
      if (evaluation.approved) {
        await storage.updateExpenseStatus(expense.id, 'approved');
      } else {
        await moveToNextApprover(expense.id, rule);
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
      
      await storage.updateExpenseStatus(expense.id, 'rejected');
      
      const updatedExpense = await storage.getExpense(expense.id);
      res.json({ expense: updatedExpense });
    } catch (error: any) {
      console.error('Reject expense error:', error);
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
        { header: 'Subject', key: 'subject', width: 30 },
        { header: 'Category', key: 'category', width: 15 },
        { header: 'Amount', key: 'amount', width: 15 },
        { header: 'Currency', key: 'currency', width: 10 },
        { header: 'Status', key: 'status', width: 15 },
      ];
      
      for (const expense of expenses) {
        const user = await storage.getUser(expense.userId);
        worksheet.addRow({
          date: expense.date.toISOString().split('T')[0],
          employee: user?.name || 'Unknown',
          subject: expense.subject,
          category: expense.category,
          amount: parseFloat(expense.amount),
          currency: expense.currency,
          status: expense.status,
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
      
      res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      res.setHeader('Content-Disposition', 'attachment; filename=expenses-report.xlsx');
      
      await workbook.xlsx.write(res);
      res.end();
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
  
  app.use('/uploads', express.static(path.join(process.cwd(), 'uploads')));

  const httpServer = createServer(app);

  return httpServer;
}
