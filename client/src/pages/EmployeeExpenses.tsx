import { motion } from 'framer-motion';
import { useQuery } from '@tanstack/react-query';
import { PlusIcon, ArrowDownTrayIcon } from '@heroicons/react/24/outline';
import { Link } from 'wouter';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ApprovalChip } from '@/components/ApprovalChip';
import { Badge } from '@/components/ui/badge';
import { expenseApi, exportApi, type Expense } from '@/lib/api';

export default function EmployeeExpenses() {
  const { data: expenses = [], isLoading } = useQuery({
    queryKey: ['/api/expenses/me'],
    queryFn: async () => {
      const response = await expenseApi.getMine();
      return response.data;
    },
  });

  const handleDownloadPDF = async (expenseId: string) => {
    try {
      await exportApi.downloadPDF(expenseId);
    } catch (e) {
      alert('Failed to download PDF. Please ensure you are logged in.');
    }
  };

  if (isLoading) {
    return <div className="p-6"><p>Loading expenses...</p></div>;
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold mb-2">My Expenses</h1>
          <p className="text-muted-foreground">View and manage your expense submissions</p>
        </div>
        <div className="flex gap-3">
          <Button
            variant="outline"
            onClick={async () => {
              try {
                await exportApi.downloadUserSummaryPDF('me');
              } catch (e) {
                alert('Failed to download summary.');
              }
            }}
          >
            <ArrowDownTrayIcon className="h-4 w-4 mr-2" />
            Download Summary
          </Button>
          <Link href="/employee/create">
            <Button data-testid="button-create-expense">
              <PlusIcon className="h-4 w-4 mr-2" />
              New Expense
            </Button>
          </Link>
        </div>
      </div>

      {expenses.length === 0 ? (
        <Card>
          <CardContent className="p-12 text-center">
            <p className="text-muted-foreground mb-4">No expenses yet</p>
            <Link href="/employee/create">
              <Button>
                <PlusIcon className="h-4 w-4 mr-2" />
                Create your first expense
              </Button>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {expenses.map((expense: Expense) => (
            <motion.div
              key={expense.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <Card className="hover-elevate">
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="space-y-1">
                      <CardTitle className="text-xl">{expense.subject}</CardTitle>
                      <div className="flex items-center gap-2">
                        <Badge variant="outline">{expense.category}</Badge>
                        <ApprovalChip status={expense.status as any} />
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-2xl font-bold font-mono">
                        ${parseFloat(expense.amount).toLocaleString()}
                      </div>
                      <div className="text-sm text-muted-foreground">{expense.currency}</div>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center justify-between">
                    <div className="space-y-1 text-sm">
                      <p className="text-muted-foreground">
                        Submitted: {new Date(expense.createdAt).toLocaleDateString()}
                      </p>
                      {expense.description && (
                        <p className="text-foreground">{expense.description}</p>
                      )}
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => handleDownloadPDF(expense.id)}
                      data-testid={`button-download-pdf-${expense.id}`}
                    >
                      <ArrowDownTrayIcon className="h-4 w-4 mr-2" />
                      Download PDF
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}
