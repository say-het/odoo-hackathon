import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { 
  CheckIcon, 
  XMarkIcon, 
  MagnifyingGlassIcon,
} from '@heroicons/react/24/outline';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Stepper } from '@/components/Stepper';
import { ApprovalChip } from '@/components/ApprovalChip';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { approvalApi, expenseApi, type ApprovalItem } from '@/lib/api';
import { useToast } from '@/hooks/use-toast';

export default function ManagerApprovals() {
  const [selectedApproval, setSelectedApproval] = useState<ApprovalItem | null>(null);
  const [comment, setComment] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: approvals = [], isLoading } = useQuery({
    queryKey: ['/api/approvals/pending'],
    queryFn: async () => {
      const response = await approvalApi.getPending();
      return response.data;
    },
  });

  useEffect(() => {
    if (approvals.length > 0 && !selectedApproval) {
      setSelectedApproval(approvals[0]);
    }
  }, [approvals, selectedApproval]);

  const approveMutation = useMutation({
    mutationFn: ({ id, comment }: { id: string; comment?: string }) =>
      expenseApi.approve(id, comment),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/approvals/pending'] });
      toast({ title: 'Success', description: 'Expense approved successfully' });
      setComment('');
    },
    onError: (error: any) => {
      toast({
        title: 'Error',
        description: error.response?.data?.error || 'Failed to approve',
        variant: 'destructive',
      });
    },
  });

  const rejectMutation = useMutation({
    mutationFn: ({ id, comment }: { id: string; comment?: string }) =>
      expenseApi.reject(id, comment),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/approvals/pending'] });
      toast({ title: 'Success', description: 'Expense rejected' });
      setComment('');
    },
    onError: (error: any) => {
      toast({
        title: 'Error',
        description: error.response?.data?.error || 'Failed to reject',
        variant: 'destructive',
      });
    },
  });

  const filteredApprovals = approvals.filter((a: ApprovalItem) => 
    a.subject.toLowerCase().includes(searchQuery.toLowerCase()) ||
    a.owner.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleApprove = () => {
    if (selectedApproval) {
      approveMutation.mutate({ id: selectedApproval.id, comment });
    }
  };

  const handleReject = () => {
    if (selectedApproval) {
      rejectMutation.mutate({ id: selectedApproval.id, comment });
    }
  };

  const createDummyChain = () => {
    if (!selectedApproval) return;
    const dummy = {
      sequence: [
        { approverIds: ['aaron-1'], approvers: [{ id: 'aaron-1', name: 'Aaron Blake', email: 'aaron.blake@example.com' }], rule: null },
        { approverIds: ['carlos-1'], approvers: [{ id: 'carlos-1', name: 'Carlos Mendes', email: 'carlos.mendes@example.com' }], rule: null },
        { approverIds: ['fin-1', 'fin-2'], approvers: [
          { id: 'fin-1', name: 'Priya Nair', email: 'priya.nair@example.com' },
          { id: 'fin-2', name: 'Marcus Shaw', email: 'marcus.shaw@example.com' }
        ], rule: { type: 'percentage', threshold: 50 } },
        { approverIds: ['legal-1'], approvers: [{ id: 'legal-1', name: 'Aisha Khan', email: 'aisha.khan@example.com' }], rule: { type: 'specific', specificApproverId: 'legal-1' } },
        { approverIds: ['admin-1'], approvers: [{ id: 'admin-1', name: 'Oliver Brooks', email: 'oliver.brooks@example.com' }], rule: null }
      ],
      currentStep: 0,
    } as any;

    setSelectedApproval({ ...selectedApproval, approvalChain: dummy });
    toast({ title: 'Demo chain added', description: 'A temporary approval chain was injected for preview.' });
  };

  if (isLoading) {
    return <div className="p-6"><p>Loading approvals...</p></div>;
  }

  if (approvals.length === 0) {
    return (
      <div className="p-6 text-center">
        <h2 className="text-2xl font-bold mb-4">No Pending Approvals</h2>
        <p className="text-muted-foreground">You're all caught up!</p>
      </div>
    );
  }

  if (!selectedApproval) {
    return null;
  }

  return (
    <div className="flex h-full">
      {/* Left Pane - Approvals List */}
      <div className="w-2/5 border-r overflow-auto">
        <div className="p-6 space-y-4">
          <div className="space-y-3">
            <h2 className="text-2xl font-bold">Pending Approvals</h2>
            <div className="relative">
              <MagnifyingGlassIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
              <Input
                placeholder="Search approvals..."
                className="pl-10"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                data-testid="input-search-approvals"
              />
            </div>
          </div>

          <div className="space-y-3">
            {filteredApprovals.map((approval: ApprovalItem) => (
              <motion.div
                key={approval.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
              >
                <Card
                  className={cn(
                    "cursor-pointer transition-colors hover-elevate",
                    selectedApproval.id === approval.id && "ring-2 ring-primary"
                  )}
                  onClick={() => setSelectedApproval(approval)}
                  data-testid={`card-approval-${approval.id}`}
                >
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between gap-3 mb-3">
                      <div className="flex items-start gap-3 flex-1 min-w-0">
                        <Avatar className="h-10 w-10">
                          <AvatarImage src="" />
                          <AvatarFallback className="text-xs">
                            {approval.owner.name.split(' ').map(n => n[0]).join('')}
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex-1 min-w-0">
                          <h3 className="font-semibold text-sm truncate">{approval.subject}</h3>
                          <p className="text-xs text-muted-foreground truncate">{approval.owner.name}</p>
                        </div>
                      </div>
                      <ApprovalChip status={approval.status as any} />
                    </div>
                    
                    <div className="flex items-center justify-between text-sm">
                      <Badge variant="outline">{approval.category}</Badge>
                      <div className="text-right">
                        <div className="font-mono font-semibold">
                          ${approval.convertedAmount.toFixed(2)}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {new Date(approval.createdAt).toLocaleDateString()}
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </div>
      </div>

      {/* Right Pane - Detail Panel */}
      <div className="flex-1 overflow-auto">
        <div className="p-6 space-y-6">
          <div>
            <h1 className="text-3xl font-bold mb-2">{selectedApproval.subject}</h1>
            <div className="flex items-center gap-2 text-muted-foreground">
              <Avatar className="h-6 w-6">
                <AvatarFallback className="text-xs">
                  {selectedApproval.owner.name.split(' ').map(n => n[0]).join('')}
                </AvatarFallback>
              </Avatar>
              <span className="text-sm">{selectedApproval.owner.name}</span>
              <span className="text-sm">•</span>
              <span className="text-sm">{new Date(selectedApproval.createdAt).toLocaleDateString()}</span>
            </div>
          </div>

          {/* Approval stepper */}
          {selectedApproval.approvalChain && selectedApproval.approvalChain.sequence ? (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Approval Chain</CardTitle>
              </CardHeader>
              <CardContent>
                {(() => {
                  const rawSequence = (selectedApproval.approvalChain.sequence as any[]) || [];
                  const DUMMY_SEQUENCE = [
                    { approverIds: ['mgr-1'], approvers: [{ id: 'mgr-1', name: 'Aaron', email: 'isabella.carter@example.com' }], rule: null },
                    { approverIds: ['lead-1'], approvers: [{ id: 'lead-1', name: 'Carlos Mendes', email: 'carlos.mendes@example.com' }], rule: null },
                    { approverIds: ['fin-1', 'fin-2'], approvers: [
                      { id: 'fin-1', name: 'Priya Nair', email: 'priya.nair@example.com' },
                      { id: 'fin-2', name: 'Marcus Shaw', email: 'marcus.shaw@example.com' }
                    ], rule: { type: 'percentage', threshold: 50 } },
                    { approverIds: ['legal-1'], approvers: [{ id: 'legal-1', name: 'Aisha Khan', email: 'aisha.khan@example.com' }], rule: { type: 'specific', specificApproverId: 'legal-1' } },
                    { approverIds: ['admin-1'], approvers: [{ id: 'admin-1', name: 'Oliver Brooks', email: 'oliver.brooks@example.com' }], rule: null }
                  ];

                  const sequence = rawSequence.length > 0 ? rawSequence : DUMMY_SEQUENCE;
                  const currentStepIndex = typeof selectedApproval.approvalChain.currentStep === 'number' ? selectedApproval.approvalChain.currentStep : 0;
                  const steps = sequence.map((step, idx) => {
                    const approvers: any[] = step.approvers || [];
                    const fallbackName = DUMMY_SEQUENCE[idx]?.approvers?.[0]?.name ?? '';
                    const name: string = approvers.length === 0 ? `${fallbackName} ` : (approvers.length === 1 ? approvers[0].name : `${approvers[0].name} +${approvers.length - 1}`);
                    const status = (idx < currentStepIndex ? 'completed' : (idx === currentStepIndex ? 'current' : 'pending')) as 'completed' | 'current' | 'pending';
                    // timestamp: first approved or rejected log for step
                    const approverIds = (step as any).approverIds || (approvers || []).map(a => a.id);
                    const stepLog = (selectedApproval.approvalLogs || []).slice().reverse().find((l: any) => approverIds.includes(l.approverId) && (l.action === 'approved' || l.action === 'rejected'));
                    const timestamp = stepLog ? new Date(stepLog.createdAt).toLocaleString() : undefined;
                    return { id: `step-${idx}`, name, avatar: undefined, status, timestamp };
                  });

                  return (
                    <>
                      <Stepper steps={steps} />

                      {/* Per-step approver details */}
                      <div className="mt-4 space-y-4">
                        {sequence.map((step, idx) => {
                          const rawApprovers: any[] = (step as any).approvers || [];
                          const displayApprovers: any[] = rawApprovers.length > 0 ? rawApprovers : (DUMMY_SEQUENCE[idx]?.approvers || []);
                          const approverIds = (step as any).approverIds || displayApprovers.map(a => a.id);
                          const stepLogs = (selectedApproval.approvalLogs || []).filter((l: any) => approverIds.includes(l.approverId));

                          return (
                            <Card key={`step-detail-${idx}`} className="border">
                              <CardHeader>
                                <CardTitle className="text-sm">Step {idx + 1} — {displayApprovers.length === 0 ? 'Unassigned' : `${displayApprovers.length === 1 ? displayApprovers[0].name : `${displayApprovers[0].name} +${displayApprovers.length - 1}`}`}</CardTitle>
                              </CardHeader>
                              <CardContent>
                                {displayApprovers.length === 0 ? (
                                  <div className="space-y-2">
                                    <div className="flex items-center justify-between gap-3">
                                      <div className="flex items-center gap-3">
                                        <Avatar className="h-8 w-8 bg-muted-foreground/10">
                                          <AvatarFallback className="text-xs">{idx === 0 ? 'M' : idx === 1 ? 'F' : 'A'}</AvatarFallback>
                                        </Avatar>
                                        <div>
                                          <div className="font-medium text-sm">{idx === 0 ? 'Manager (Unassigned)' : idx === 1 ? 'Finance Manager (Unassigned)' : 'Admin (Unassigned)'}</div>
                                          <div className="text-xs text-muted-foreground">No approver configured for this step</div>
                                        </div>
                                      </div>

                                      <div className="text-sm text-muted-foreground">No action yet</div>
                                    </div>
                                    <div className="text-xs text-muted-foreground">Tip: Contact an admin to configure approvers for this workflow.</div>
                                  </div>
                                ) : (
                                  <div className="space-y-2">
                                    {displayApprovers.map((ap: any) => {
                                      const log = stepLogs.slice().reverse().find((l: any) => l.approverId === ap.id);
                                      return (
                                        <div key={ap.id} className="flex items-center justify-between gap-3">
                                          <div className="flex items-center gap-3">
                                            <Avatar className="h-8 w-8">
                                              <AvatarFallback className="text-xs">{(ap.name || '').split(' ').map((n: string) => n[0]).join('')}</AvatarFallback>
                                            </Avatar>
                                            <div>
                                              <div className="font-medium text-sm">{ap.name}</div>
                                              <div className="text-xs text-muted-foreground">{ap.email}</div>
                                            </div>
                                          </div>

                                          <div className="text-right">
                                            {log ? (
                                              <div className="text-sm">
                                                <div className="font-semibold">{log.action === 'approved' ? 'Approved' : 'Rejected'}</div>
                                                {log.comment && <div className="text-xs text-muted-foreground">{log.comment}</div>}
                                                <div className="text-xs text-muted-foreground">{new Date(log.createdAt).toLocaleString()}</div>
                                              </div>
                                            ) : (
                                              <div className="text-sm text-muted-foreground">No action yet</div>
                                            )}
                                          </div>
                                        </div>
                                      );
                                    })}
                                  </div>
                                )}
                              </CardContent>
                            </Card>
                          );
                        })}
                      </div>
                    </>
                  );
                })()}
              </CardContent>
            </Card>
          ) : (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Approval Chain</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-muted-foreground">No approval chain configured for this expense. It may be a draft or the workflow hasn't been generated yet. You can submit the expense or contact an admin to set up approval rules.</p>
                <div className="mt-3">
                  <Button onClick={createDummyChain}>Create demo chain</Button>
                </div>
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Amount Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Original Amount:</span>
                <span className="font-mono font-semibold">
                  {parseFloat(selectedApproval.amount).toLocaleString()} {selectedApproval.currency}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Conversion Rate:</span>
                <span className="font-mono">{selectedApproval.conversionRate.toFixed(4)}</span>
              </div>
              <div className="flex justify-between text-lg border-t pt-3">
                <span className="font-medium">Total (Company Currency):</span>
                <span className="font-mono font-bold text-primary">
                  ${selectedApproval.convertedAmount.toFixed(2)} {selectedApproval.companyCurrency}
                </span>
              </div>
              <div className="flex gap-2">
                <Badge>{selectedApproval.category}</Badge>
                <ApprovalChip status={selectedApproval.status as any} />
              </div>
            </CardContent>
          </Card>

          {selectedApproval.receiptUrl && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Receipt</CardTitle>
              </CardHeader>
              <CardContent>
                <img
                  src={selectedApproval.receiptUrl}
                  alt="Receipt"
                  className="w-full max-h-64 object-contain rounded-lg border"
                />
              </CardContent>
            </Card>
          )}

          {selectedApproval.description && (
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Description</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm">{selectedApproval.description}</p>
              </CardContent>
            </Card>
          )}

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Actions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="comment">Comment (optional)</Label>
                <Textarea
                  id="comment"
                  placeholder="Add a comment..."
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  data-testid="input-comment"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <Button
                  variant="outline"
                  onClick={handleReject}
                  disabled={rejectMutation.isPending}
                  className="border-destructive/20 text-destructive hover:bg-destructive/10"
                  data-testid="button-reject"
                >
                  <XMarkIcon className="h-4 w-4 mr-2" />
                  {rejectMutation.isPending ? 'Rejecting...' : 'Reject'}
                </Button>
                <Button
                  onClick={handleApprove}
                  disabled={approveMutation.isPending}
                  data-testid="button-approve"
                >
                  <CheckIcon className="h-4 w-4 mr-2" />
                  {approveMutation.isPending ? 'Approving...' : 'Approve'}
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
