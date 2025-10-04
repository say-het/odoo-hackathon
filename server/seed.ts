import bcrypt from "bcrypt";
import mongoose from "mongoose";
import type { IStorage } from "./storage";

const PASSWORD = "12345678";

type SeedUser = {
  email: string;
  name: string;
  role: "admin" | "manager" | "employee";
  managerEmail?: string;
};

type SeedExpense = {
  userEmail: string;
  subject: string;
  description: string;
  amount: string;
  currency: string;
  category: string;
  date: string;
  status: "draft" | "pending" | "approved" | "rejected";
  isManagerApprover?: boolean;
  approvalSequence?: string[];
  approvalLogs?: Array<{
    approverEmail: string;
    action: "submitted" | "approved" | "rejected" | "commented";
    comment?: string;
  }>;
};

export async function seedDemoData(storage: IStorage) {
  const existingAdmin = await storage.getUserByEmail("adminuser1@gmail.com");
  if (existingAdmin) {
    return;
  }

  const company = await storage.createCompany({
    name: "Acme Global",
    country: "United States",
    baseCurrency: "USD",
  });

  const hashedPassword = await bcrypt.hash(PASSWORD, 10);
  const createdUsers = new Map<string, string>();

  const users: SeedUser[] = [
    { email: "adminuser1@gmail.com", name: "Amelia Admin", role: "admin" },
    { email: "adminuser2@gmail.com", name: "Aaron Admin", role: "admin" },
    { email: "manager1@gmail.com", name: "Morgan Manager", role: "manager" },
    { email: "manager2@gmail.com", name: "Marie Manager", role: "manager" },
    { email: "employee1@gmail.com", name: "Evelyn Employee", role: "employee", managerEmail: "manager1@gmail.com" },
    { email: "employee2@gmail.com", name: "Ethan Employee", role: "employee", managerEmail: "manager1@gmail.com" },
    { email: "employee3@gmail.com", name: "Priya Patel", role: "employee", managerEmail: "manager2@gmail.com" },
    { email: "employee4@gmail.com", name: "Luis Alvarez", role: "employee", managerEmail: "manager2@gmail.com" },
  ];

  // Add 30 dummy users user1..user30 all with password PASSWORD under manager1/manager2 alternating
  for (let i = 1; i <= 30; i++) {
    users.push({
      email: `user${i}@gmail.com`,
      name: `User ${i}`,
      role: "employee",
      managerEmail: i % 2 === 0 ? "manager1@gmail.com" : "manager2@gmail.com",
    });
  }

  for (const user of users) {
    const existingUser = await storage.getUserByEmail(user.email);
    if (existingUser) {
      createdUsers.set(user.email, existingUser.id);
      continue;
    }

    const managerId = user.managerEmail
      ? createdUsers.get(user.managerEmail) ?? null
      : null;

    const created = await storage.createUser({
      email: user.email,
      password: hashedPassword,
      name: user.name,
      role: user.role,
      companyId: company.id,
      managerId,
      avatar: null,
    });

    createdUsers.set(user.email, created.id);
  }

  const expenses: SeedExpense[] = [
    {
      userEmail: "employee1@gmail.com",
      subject: "Conference Travel - NYC",
      description: "Flight and hotel for FinOps Summit",
      amount: "845.32",
      currency: "USD",
      category: "Travel",
      date: "2025-03-14",
      status: "approved",
      isManagerApprover: true,
      approvalSequence: ["manager1@gmail.com", "adminuser1@gmail.com"],
      approvalLogs: [
        { approverEmail: "employee1@gmail.com", action: "submitted" },
        { approverEmail: "manager1@gmail.com", action: "approved", comment: "Looks good." },
        { approverEmail: "adminuser1@gmail.com", action: "approved", comment: "Approved for reimbursement." },
      ],
    },
    {
      userEmail: "employee1@gmail.com",
      subject: "Client Dinner - Boston",
      description: "Dinner with ACME Retail leadership",
      amount: "212.45",
      currency: "USD",
      category: "Meals",
      date: "2025-03-28",
      status: "pending",
      isManagerApprover: true,
      approvalSequence: ["manager1@gmail.com", "adminuser1@gmail.com"],
      approvalLogs: [
        { approverEmail: "employee1@gmail.com", action: "submitted" },
        { approverEmail: "manager1@gmail.com", action: "approved", comment: "Dinner with client" },
      ],
    },
    {
      userEmail: "employee2@gmail.com",
      subject: "Home Office Furnishing",
      description: "Standing desk and ergonomic chair",
      amount: "624.99",
      currency: "USD",
      category: "Equipment",
      date: "2025-02-10",
      status: "approved",
      approvalSequence: ["manager1@gmail.com"],
      approvalLogs: [
        { approverEmail: "employee2@gmail.com", action: "submitted" },
        { approverEmail: "manager1@gmail.com", action: "approved", comment: "Approved per WFH policy" },
      ],
    },
    {
      userEmail: "employee3@gmail.com",
      subject: "Marketing Swag",
      description: "Printed brochures and giveaways for trade show",
      amount: "980.00",
      currency: "USD",
      category: "Marketing",
      date: "2025-03-05",
      status: "rejected",
      approvalSequence: ["manager2@gmail.com", "adminuser2@gmail.com"],
      approvalLogs: [
        { approverEmail: "employee3@gmail.com", action: "submitted" },
        { approverEmail: "manager2@gmail.com", action: "rejected", comment: "Over budget for Q1 events" },
      ],
    },
    {
      userEmail: "employee4@gmail.com",
      subject: "Taxi - Client Site",
      description: "Taxi ride to visit client site",
      amount: "54.20",
      currency: "USD",
      category: "Travel",
      date: "2025-03-30",
      status: "pending",
      approvalSequence: ["manager2@gmail.com", "adminuser2@gmail.com"],
      approvalLogs: [
        { approverEmail: "employee4@gmail.com", action: "submitted" },
      ],
    },
    {
      userEmail: "employee2@gmail.com",
      subject: "Software Subscription",
      description: "Monthly subscription for analytics platform",
      amount: "129.00",
      currency: "USD",
      category: "Software",
      date: "2025-04-01",
      status: "draft",
    },
  ];

  // Random helper
  const rand = (min: number, max: number) => Math.floor(Math.random() * (max - min + 1)) + min;
  const pick = <T,>(arr: T[]) => arr[rand(0, arr.length - 1)];

  const categories = ["Travel", "Meals", "Office", "Marketing", "Software", "Other"];
  const currencies = ["USD", "EUR", "GBP", "JPY"];

  // For each dummy user, create 2-4 expenses with varied statuses and optional approval chains/logs
  for (let i = 1; i <= 30; i++) {
    const email = `user${i}@gmail.com`;
    const count = rand(2, 4);
    for (let j = 0; j < count; j++) {
      const amount = (rand(10, 1500) + Math.random()).toFixed(2);
      const month = String(rand(1, 9)).padStart(2, '0');
      const day = String(rand(1, 28)).padStart(2, '0');
      const status: SeedExpense["status"] = pick(["draft", "pending", "approved", "rejected"]);
      const currency = pick(currencies);
      const category = pick(categories);

      const seq = [
        (i % 2 === 0 ? "manager1@gmail.com" : "manager2@gmail.com"),
        pick(["adminuser1@gmail.com", "adminuser2@gmail.com"]),
      ];

      const logs: SeedExpense["approvalLogs"] = [
        { approverEmail: email, action: "submitted" },
      ];
      if (status === "approved") {
        logs.push({ approverEmail: seq[0], action: "approved", comment: "OK" });
        logs.push({ approverEmail: seq[1], action: "approved", comment: "Approved" });
      } else if (status === "pending") {
        logs.push({ approverEmail: seq[0], action: "approved", comment: "Looks fine" });
      } else if (status === "rejected") {
        logs.push({ approverEmail: seq[0], action: "rejected", comment: "Insufficient info" });
      }

      expenses.push({
        userEmail: email,
        subject: `${category} Expense ${j + 1}`,
        description: `Auto generated ${category} expense ${j + 1}`,
        amount,
        currency,
        category,
        date: `2025-0${month}-${day}`,
        status,
        isManagerApprover: true,
        approvalSequence: seq,
        approvalLogs: logs,
      });
    }
  }

  for (const expenseSeed of expenses) {
    const userId = createdUsers.get(expenseSeed.userEmail);
    if (!userId) continue;

    const expense = await storage.createExpense({
      userId,
      companyId: company.id,
      subject: expenseSeed.subject,
      description: expenseSeed.description,
      amount: expenseSeed.amount,
      currency: expenseSeed.currency,
      category: expenseSeed.category,
      date: new Date(expenseSeed.date),
      receiptUrl: null,
      receiptName: null,
      isManagerApprover: expenseSeed.isManagerApprover ?? false,
    });

    let ruleId: string | null = null;
    if (expenseSeed.approvalSequence && expenseSeed.approvalSequence.length) {
      const sequenceIds = expenseSeed.approvalSequence
        .map((email) => createdUsers.get(email))
        .filter((id): id is string => Boolean(id));

      if (sequenceIds.length) {
        const rule = await storage.createApprovalRule({
          expenseId: expense.id,
          sequence: [ { approverIds: sequenceIds, rule: null } ],
        } as any);
        ruleId = rule.id;

        if (expenseSeed.status === "approved" || expenseSeed.status === "rejected") {
          await storage.updateApprovalRule(rule.id, {
            currentStep: sequenceIds.length - 1,
          });
        } else if (expenseSeed.status === "pending") {
          const currentStep = Math.min(expenseSeed.approvalLogs?.length ?? 1, sequenceIds.length - 1);
          await storage.updateApprovalRule(rule.id, { currentStep });
        }
      }
    }

    if (expenseSeed.approvalLogs) {
      for (const log of expenseSeed.approvalLogs) {
        const approverId = createdUsers.get(log.approverEmail);
        if (!approverId) continue;

        await storage.createApprovalLog({
          expenseId: expense.id,
          approverId,
          action: log.action,
          comment: log.comment ?? null,
        });
      }
    }

    if (expenseSeed.status !== "draft") {
      await storage.updateExpenseStatus(expense.id, expenseSeed.status);
    }

    if (expenseSeed.status === "pending" && ruleId) {
      // ensure rule current step reflects pending approver (last log).
      const logsCount = expenseSeed.approvalLogs?.length ?? 0;
      await storage.updateApprovalRule(ruleId, {
        currentStep: Math.min(logsCount, (expenseSeed.approvalSequence?.length ?? 1) - 1),
      });
    }
  }
}

// Drop Mongo DB and seed fresh dataset with 30 emp users and realistic expenses
export async function resetAndSeedMongo(storage: IStorage) {
  if (!process.env.MONGODB_URI) {
    throw new Error('MONGODB_URI is not set; reset requires Mongo backend');
  }
  // Ensure connected
  if (!mongoose.connection.readyState) {
    await mongoose.connect(process.env.MONGODB_URI, { dbName: process.env.MONGODB_DB || 'expesmane' } as any);
  }

  await mongoose.connection.dropDatabase();

  const company = await storage.createCompany({
    name: "Acme Co",
    country: "United States",
    baseCurrency: "USD",
  });

  const hashedPassword = await bcrypt.hash(PASSWORD, 10);

  // Seed two admins and two managers to support approvals
  const createdUsers = new Map<string, string>();
  const seedUsers = [
    { email: "adminuser1@gmail.com", name: "Admin One", role: "admin" as const },
    { email: "adminuser2@gmail.com", name: "Admin Two", role: "admin" as const },
    { email: "manager1@gmail.com", name: "Manager One", role: "manager" as const },
    { email: "manager2@gmail.com", name: "Manager Two", role: "manager" as const },
  ];

  for (const u of seedUsers) {
    const created = await storage.createUser({
      email: u.email,
      password: hashedPassword,
      name: u.name,
      role: u.role,
      companyId: company.id,
      managerId: null,
      avatar: null,
    });
    createdUsers.set(u.email, created.id);
  }

  // Link emp users to alternating managers
  for (let i = 1; i <= 30; i++) {
    const email = `emp${i}@gmail.com`;
    const created = await storage.createUser({
      email,
      password: hashedPassword,
      name: `Employee ${i}`,
      role: "employee",
      companyId: company.id,
      managerId: i % 2 === 0 ? createdUsers.get("manager1@gmail.com")! : createdUsers.get("manager2@gmail.com")!,
      avatar: null,
      // include demo payment details
      paymentBankName: i % 3 === 0 ? 'HDFC Bank' : i % 3 === 1 ? 'Chase Bank' : 'HSBC',
      paymentAccountNumber: `ACCT-${100000 + i}`,
      paymentIFSCOrSWIFT: i % 2 === 0 ? 'HDFC0001234' : 'CHASUS33',
      paymentUPI: i % 2 === 1 ? `emp${i}@okhdfcbank` : null,
    });
    createdUsers.set(email, created.id);
  }

  const rand = (min: number, max: number) => Math.floor(Math.random() * (max - min + 1)) + min;
  const pick = <T,>(arr: T[]) => arr[rand(0, arr.length - 1)];
  const categories = ["Travel", "Meals", "Office", "Marketing", "Software", "Other"];
  const currencies = ["USD", "EUR", "GBP", "JPY"];

  // Seed expenses for each employee 3-5 each with varied statuses and logs
  for (let i = 1; i <= 30; i++) {
    const email = `emp${i}@gmail.com`;
    const userId = createdUsers.get(email)!;
    const count = rand(3, 5);
    for (let j = 0; j < count; j++) {
      const amount = (rand(20, 2000) + Math.random()).toFixed(2);
      const month = String(rand(1, 9)).padStart(2, '0');
      const day = String(rand(1, 28)).padStart(2, '0');
      const status = pick(["draft", "pending", "approved", "rejected"] as const);
      const currency = pick(currencies);
      const category = pick(categories);

      const expense = await storage.createExpense({
        userId,
        companyId: company.id,
        subject: `${category} Expense ${j + 1}`,
        description: `Auto generated expense ${j + 1} for ${email}`,
        amount,
        currency,
        category,
        date: new Date(`2025-0${month}-${day}`),
        receiptUrl: null,
        receiptName: null,
        isManagerApprover: true,
      });

      // Set up approval chain managers -> admin
      const mgr = i % 2 === 0 ? createdUsers.get("manager1@gmail.com")! : createdUsers.get("manager2@gmail.com")!;
      const admin = createdUsers.get("adminuser1@gmail.com")!;
      const rule = await storage.createApprovalRule({
        expenseId: expense.id,
        sequence: [
          { approverIds: [mgr], rule: null },
          { approverIds: [admin], rule: null },
        ],
      } as any);

      // Create logs per status
      await storage.createApprovalLog({ expenseId: expense.id, approverId: userId, action: 'submitted', comment: null });
      if (status === 'approved') {
        await storage.createApprovalLog({ expenseId: expense.id, approverId: mgr, action: 'approved', comment: 'Looks good' });
        await storage.createApprovalLog({ expenseId: expense.id, approverId: admin, action: 'approved', comment: 'Approved' });
        await storage.updateApprovalRule(rule.id, { currentStep: 1 });
        await storage.updateExpenseStatus(expense.id, 'approved');
      } else if (status === 'pending') {
        await storage.createApprovalLog({ expenseId: expense.id, approverId: mgr, action: 'approved', comment: 'OK' });
        await storage.updateApprovalRule(rule.id, { currentStep: 1 });
        await storage.updateExpenseStatus(expense.id, 'pending');
      } else if (status === 'rejected') {
        await storage.createApprovalLog({ expenseId: expense.id, approverId: mgr, action: 'rejected', comment: 'Insufficient info' });
        await storage.updateApprovalRule(rule.id, { currentStep: 0 });
        await storage.updateExpenseStatus(expense.id, 'rejected');
      } else {
        // draft
      }
    }
  }

  return { ok: true };
}
