import { motion } from 'framer-motion';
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
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';

// todo: remove mock functionality
const mockStats = [
  { label: 'Total Users', value: '124', icon: UsersIcon, color: 'text-blue-600' },
  { label: 'Total Expenses', value: '1,847', icon: DocumentTextIcon, color: 'text-purple-600' },
  { label: 'Pending Approvals', value: '23', icon: ClockIcon, color: 'text-amber-600' },
  { label: 'Approved This Month', value: '156', icon: CheckCircleIcon, color: 'text-green-600' },
];

const mockExpenses = [
  {
    id: '1',
    subject: 'Q4 Marketing Campaign',
    user: 'Sarah Johnson',
    amount: 3575.50,
    status: 'pending' as const,
    date: '2 hours ago',
  },
  {
    id: '2',
    subject: 'Team Building Event',
    user: 'Mike Chen',
    amount: 1850.00,
    status: 'approved' as const,
    date: '5 hours ago',
  },
  {
    id: '3',
    subject: 'Client Dinner - Tokyo',
    user: 'Emily Davis',
    amount: 305.42,
    status: 'rejected' as const,
    date: '1 day ago',
  },
  {
    id: '4',
    subject: 'Office Supplies',
    user: 'John Smith',
    amount: 450.00,
    status: 'approved' as const,
    date: '2 days ago',
  },
];

export default function AdminDashboard() {
  const handleExport = () => {
    console.log('Exporting to Excel...');
  };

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
          <div className="space-y-3">
            {mockExpenses.map((expense) => (
              <motion.div
                key={expense.id}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="flex items-center justify-between p-4 border rounded-lg hover-elevate"
              >
                <div className="flex items-center gap-4 flex-1">
                  <Avatar>
                    <AvatarFallback>
                      {expense.user.split(' ').map(n => n[0]).join('')}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold truncate">{expense.subject}</h3>
                    <p className="text-sm text-muted-foreground">{expense.user}</p>
                  </div>
                </div>

                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <div className="font-mono font-semibold">${expense.amount.toLocaleString()}</div>
                    <div className="text-xs text-muted-foreground">{expense.date}</div>
                  </div>
                  <ApprovalChip status={expense.status} />
                </div>
              </motion.div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
