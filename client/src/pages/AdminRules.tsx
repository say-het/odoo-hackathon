import { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select, SelectItem } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { api } from '@/lib/api';

export default function AdminRules() {
  const [steps, setSteps] = useState<any[]>([{ approverIds: [], rule: { type: 'unanimous' } }]);
  const queryClient = useQueryClient();

  const { data: users = [] } = useQuery({
    queryKey: ['/api/users'],
    queryFn: async () => {
      const res = await api.get('/users');
      return res.data;
    },
  });

  // Placeholder users shown when company has no users yet (helps demo the UI)
  const placeholderUsers = [
    { id: 'placeholder-manager-1', name: 'Manager Placeholder', email: 'manager@example.local' },
    { id: 'placeholder-admin-1', name: 'Admin Placeholder', email: 'admin@example.local' },
  ];
  const effectiveUsers = (users || []).length > 0 ? users : placeholderUsers;
  const usingPlaceholders = (users || []).length === 0;

  const createRule = useMutation({
    mutationFn: async (payload: any) => api.post('/approval-rules', payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/approval-rules'] });
    },
  });

  const addStep = () => setSteps(s => [...s, { approverIds: [], rule: { type: 'unanimous' } }]);
  const removeStep = (idx: number) => setSteps(s => s.filter((_, i) => i !== idx));

  const updateStep = (idx: number, patch: any) => setSteps(s => s.map((st, i) => i === idx ? { ...st, ...patch } : st));

  const handleSubmit = () => {
    createRule.mutate({ sequence: steps, currentStep: 0 });
  };

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold mb-4">Approval Rules</h1>
      <Card>
        <CardHeader>
          <CardTitle>Create Rule</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {steps.map((step, idx) => (
              <div key={idx} className="p-3 border rounded">
                <div className="flex items-center justify-between mb-2">
                  <div className="font-medium">Step {idx + 1}</div>
                  <div className="flex gap-2">
                    <Button variant="ghost" onClick={() => removeStep(idx)}>Remove</Button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label>Approvers</Label>
                    <Select
                      value={(step.approverIds || []).join(',')}
                      onValueChange={(v: string) => updateStep(idx, { approverIds: v ? v.split(',') : [] })}
                    >
                      {effectiveUsers.map((u: any) => (
                        <SelectItem key={u.id} value={u.id}>{u.name} ({u.email})</SelectItem>
                      ))}
                    </Select>
                  </div>

                  <div>
                    <Label>Rule Type</Label>
                    <Select value={step.rule?.type || 'unanimous'} onValueChange={(v: string) => updateStep(idx, { rule: { ...(step.rule || {}), type: v } })}>
                      <SelectItem value="percentage">Percentage</SelectItem>
                      <SelectItem value="specific">Specific</SelectItem>
                      <SelectItem value="hybrid">Hybrid</SelectItem>
                      <SelectItem value="unanimous">Unanimous</SelectItem>
                    </Select>
                    {step.rule?.type === 'percentage' && (
                      <div className="mt-2">
                        <Label>Threshold (%)</Label>
                        <Input type="number" value={step.rule?.threshold ?? 100} onChange={(e) => updateStep(idx, { rule: { ...(step.rule || {}), threshold: Number(e.target.value) } })} />
                      </div>
                    )}
                    {step.rule?.type === 'specific' && (
                      <div className="mt-2">
                        <Label>Specific Approver</Label>
                        <Select value={step.rule?.specificApproverId || ''} onValueChange={(v: string) => updateStep(idx, { rule: { ...(step.rule || {}), specificApproverId: v } })}>
                          <SelectItem value="">-- select --</SelectItem>
                          {users.map((u: any) => (
                            <SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>
                          ))}
                        </Select>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}

            <div className="flex gap-2">
              <Button onClick={addStep}>Add Step</Button>
              <Button onClick={handleSubmit} disabled={createRule.isPending || usingPlaceholders}>
                Create Rule
              </Button>
              {usingPlaceholders && (
                <div className="text-xs text-muted-foreground mt-2">No company users found — showing placeholder approvers. Create real users before saving rules.</div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
