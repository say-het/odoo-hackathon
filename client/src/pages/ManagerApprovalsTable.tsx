import { useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { approvalApi, expenseApi, type ApprovalItem } from '@/lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { ApprovalChip } from '@/components/ApprovalChip';
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

export default function ManagerApprovalsTable() {
  const queryClient = useQueryClient();

  const { data: approvals = [], isLoading } = useQuery({
    queryKey: ['/api/approvals/pending'],
    queryFn: async () => (await approvalApi.getPending()).data,
  });

  const totalConverted = useMemo(
    () => approvals.reduce((sum: number, a: any) => sum + (a.convertedAmount || 0), 0),
    [approvals]
  );
  const companyCurrency = approvals[0]?.companyCurrency || '';

  const approveMutation = useMutation({
    mutationFn: ({ id }: { id: string }) => expenseApi.approve(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['/api/approvals/pending'] }),
  });

  const rejectMutation = useMutation({
    mutationFn: ({ id }: { id: string }) => expenseApi.reject(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['/api/approvals/pending'] }),
  });

  if (isLoading) return <div className="p-6">Loading approvals...</div>;

  return (
    <div className="p-6 space-y-6">
      <div className="space-y-1">
        <h1 className="text-3xl font-bold">Manager's View</h1>
        <p className="text-muted-foreground">Approvals to review</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>
            Total amount (in company's currency) = {totalConverted.toLocaleString(undefined, { maximumFractionDigits: 2 })}
            {companyCurrency ? ` ${companyCurrency}` : ''}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableCaption>Pending approvals routed to you.</TableCaption>
            <TableHeader>
              <TableRow>
                <TableHead>Approval Subject</TableHead>
                <TableHead>Request Owner</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Amount (Company Currency)</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {approvals.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center text-muted-foreground">No approvals</TableCell>
                </TableRow>
              ) : (
                approvals.map((a: ApprovalItem) => (
                  <TableRow key={a.id}>
                    <TableCell>{a.subject || 'None'}</TableCell>
                    <TableCell>{a.owner?.name || 'Unknown'}</TableCell>
                    <TableCell>{a.category}</TableCell>
                    <TableCell>
                      <ApprovalChip status={a.status as any} />
                    </TableCell>
                    <TableCell className="text-right font-mono">
                      {a.convertedAmount?.toLocaleString(undefined, { maximumFractionDigits: 2 })}
                      {companyCurrency ? ` ${companyCurrency}` : ''}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => approveMutation.mutate({ id: a.id })}
                          disabled={approveMutation.isPending}
                        >
                          Approve
                        </Button>
                        <Button
                          size="sm"
                          onClick={() => rejectMutation.mutate({ id: a.id })}
                          disabled={rejectMutation.isPending}
                          className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                        >
                          Reject
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
