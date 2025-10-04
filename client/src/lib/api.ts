import axios from 'axios';

const API_BASE = '/api';

export const api = axios.create({
  baseURL: API_BASE,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export interface User {
  id: string;
  email: string;
  name: string;
  role: 'admin' | 'manager' | 'employee';
  avatar?: string;
}

export interface Expense {
  id: string;
  userId: string;
  companyId: string;
  subject: string;
  description: string | null;
  amount: string;
  currency: string;
  category: string;
  date: string;
  status: string;
  receiptUrl: string | null;
  receiptName: string | null;
  isManagerApprover: boolean | null;
  createdAt: string;
  updatedAt: string;
}

export interface ApprovalItem extends Expense {
  owner: { name: string; email: string };
  companyCurrency: string;
  convertedAmount: number;
  conversionRate: number;
  approvalChain: any;
  approvalLogs: any[];
}

export const authApi = {
  signup: (data: { email: string; password: string; name: string; country: string }) =>
    api.post('/auth/signup', data),
  login: (data: { email: string; password: string }) =>
    api.post('/auth/login', data),
};

export const userApi = {
  getAll: () => api.get<User[]>('/users'),
  create: (data: { email: string; password: string; name: string; role: string; managerId?: string }) =>
    api.post('/users', data),
  updateRole: (id: string, role: 'admin' | 'manager' | 'employee') =>
    api.put(`/users/${id}/role`, { role }),
};

export const expenseApi = {
  create: (formData: FormData) => api.post('/expenses', formData),
  getMine: () => api.get<Expense[]>('/expenses/me'),
  getCompany: () => api.get<Expense[]>('/expenses/company'),
  getById: (id: string) => api.get(`/expenses/${id}`),
  submit: (id: string) => api.post(`/expenses/${id}/submit`),
  approve: (id: string, comment?: string) => api.post(`/expenses/${id}/approve`, { comment }),
  reject: (id: string, comment?: string) => api.post(`/expenses/${id}/reject`, { comment }),
};

export const approvalApi = {
  getPending: () => api.get<ApprovalItem[]>('/approvals/pending'),
};

export const utilityApi = {
  convert: (from: string, to: string, amount: number) =>
    api.get('/convert', { params: { from, to, amount } }),
  getCountries: () => api.get('/countries'),
};

export const exportApi = {
  downloadExcel: async () => {
    const token = localStorage.getItem('token');
    const res = await fetch('/api/export/expenses/excel', {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!res.ok) throw new Error('Failed to download excel');
    const blob = await res.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'expenses-report.xlsx';
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.URL.revokeObjectURL(url);
  },
  downloadPDF: async (expenseId: string) => {
    const token = localStorage.getItem('token');
    const res = await fetch(`/api/export/expenses/${expenseId}/pdf`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!res.ok) throw new Error('Failed to download pdf');
    const blob = await res.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `expense-${expenseId}.pdf`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.URL.revokeObjectURL(url);
  },
  downloadUserSummaryPDF: async (userId: string | 'me' = 'me') => {
    const token = localStorage.getItem('token');
    const res = await fetch(`/api/export/users/${userId}/summary.pdf`, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!res.ok) throw new Error('Failed to download pdf');
    const blob = await res.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `user-${userId}-summary.pdf`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.URL.revokeObjectURL(url);
  },
};
