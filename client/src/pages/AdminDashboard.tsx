import { motion } from 'framer-motion';
import { useQuery } from '@tanstack/react-query';
import {
  UsersIcon,
  DocumentTextIcon,
  CheckCircleIcon,
  ClockIcon,
  ArrowDownTrayIcon,
} from '@heroicons/react/24/outline';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ApprovalChip } from '@/components/ApprovalChip';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { expenseApi, userApi, exportApi } from '@/lib/api';

export default function AdminDashboard() {
  const { data: expenses = [], isLoading: expensesLoading } = useQuery({
    queryKey: ['/api/expenses/company'],
    queryFn: async () => {
      const response = await expenseApi.getCompany();
      return response.data;
    },
  });

  const { data: users = [], isLoading: usersLoading } = useQuery({
    queryKey: ['/api/users'],
    queryFn: async () => {
      const response = await userApi.getAll();
      return response.data;
    },
  });

  const stats = {
    totalUsers: users.length,
    totalExpenses: expenses.length,
    pendingApprovals: expenses.filter((e: any) => e.status === 'pending').length,
    approvedThisMonth: expenses.filter((e: any) => {
      if (e.status !== 'approved') return false;
      const expenseDate = new Date(e.createdAt);
      const now = new Date();
      return expenseDate.getMonth() === now.getMonth() &&
             expenseDate.getFullYear() === now.getFullYear();
    }).length,
  };

  const mockStats = [
    { label: 'Total Users', value: stats.totalUsers.toString(), icon: UsersIcon, color: 'text-blue-600' },
    { label: 'Total Expenses', value: stats.totalExpenses.toString(), icon: DocumentTextIcon, color: 'text-purple-600' },
    { label: 'Pending Approvals', value: stats.pendingApprovals.toString(), icon: ClockIcon, color: 'text-amber-600' },
    { label: 'Approved This Month', value: stats.approvedThisMonth.toString(), icon: CheckCircleIcon, color: 'text-green-600' },
  ];

  const handleExport = async () => {
    try {
      await exportApi.downloadExcel();
    } catch (e) {
      alert('Failed to export. Please ensure you are logged in as admin.');
    }
  };

  if (expensesLoading || usersLoading) {
    return <div className="p-6"><p>Loading dashboard...</p></div>;
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold mb-2">Admin Dashboard</h1>
          <p className="text-muted-foreground">Overview of all expenses and users</p>
        </div>
        <Button onClick={handleExport} data-testid="button-export">
          <ArrowDownTrayIcon className="h-4 w-4 mr-2" />
          Export to Excel
        </Button>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        {mockStats.map((stat, idx) => {
          const Icon = stat.icon;
          return (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.1 }}
            >
              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium text-muted-foreground">{stat.label}</span>
                    <Icon className={`h-5 w-5 ${stat.color}`} />
                  </div>
                  <div className="text-3xl font-bold">{stat.value}</div>
                </CardContent>
              </Card>
            </motion.div>
          );
        })}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Recent Expenses</CardTitle>
        </CardHeader>
        <CardContent>
          {expenses.length === 0 ? (
            <p className="text-center text-muted-foreground py-8">No expenses yet</p>
          ) : (
            <div className="space-y-3">
              {expenses.slice(0, 10).map((expense: any) => (
                <motion.div
                  key={expense.id}
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="flex items-center justify-between p-4 border rounded-lg hover-elevate"
                >
                  <div className="flex items-center gap-4 flex-1">
                    <Avatar>
                      <AvatarFallback>
                        {expense.userName?.split(' ').map((n: string) => n[0]).join('') || 'U'}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-semibold truncate">{expense.subject}</h3>
                      <p className="text-sm text-muted-foreground">{expense.userName}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <div className="font-mono font-semibold">${parseFloat(expense.amount).toLocaleString()}</div>
                      <div className="text-xs text-muted-foreground">
                        {new Date(expense.createdAt).toLocaleDateString()}
                      </div>
                    </div>
                    <ApprovalChip status={expense.status as any} />
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
