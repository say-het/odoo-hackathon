import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { userApi } from '@/lib/api';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

export default function AdminUsers() {
  const qc = useQueryClient();
  const { data: users = [], isLoading } = useQuery({
    queryKey: ['/api/users'],
    queryFn: async () => (await userApi.getAll()).data,
  });

  const updateRole = useMutation({
    mutationFn: ({ id, role }: { id: string; role: 'admin' | 'manager' | 'employee' }) =>
      userApi.updateRole(id, role),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['/api/users'] }),
  });

  const [form, setForm] = useState({ email: '', name: '', password: '12345678', role: 'employee', managerId: 'none' });
  const createUser = useMutation({
    mutationFn: (data: any) => userApi.create(data),
    onSuccess: async () => {
      await qc.invalidateQueries({ queryKey: ['/api/users'] });
      setForm({ email: '', name: '', password: '12345678', role: 'employee', managerId: '' });
    },
  });

  if (isLoading) return <div className="p-6">Loading users...</div>;

  return (
    <div className="p-6 space-y-6">
      <h1 className="text-3xl font-bold">User Management</h1>
      <Card>
        <CardHeader>
          <CardTitle>Users</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="p-3 border rounded-lg mb-4">
            <div className="font-semibold mb-2">Create User</div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Email</Label>
                <Input value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
              </div>
              <div>
                <Label>Name</Label>
                <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </div>
              <div>
                <Label>Role</Label>
                <Select value={form.role} onValueChange={(v) => setForm({ ...form, role: v })}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="employee">Employee</SelectItem>
                    <SelectItem value="manager">Manager</SelectItem>
                    <SelectItem value="admin">Admin</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Manager</Label>
                <Select value={form.managerId} onValueChange={(v) => setForm({ ...form, managerId: v })}>
                  <SelectTrigger>
                    <SelectValue placeholder="(none)" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">(none)</SelectItem>
                    {users.filter((u: any) => u.role === 'manager').map((m: any) => (
                      <SelectItem key={m.id} value={m.id}>{m.name} — {m.email}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="mt-3">
              <Button onClick={() => createUser.mutate({
                email: form.email,
                password: form.password,
                name: form.name,
                role: form.role,
                managerId: form.managerId === 'none' ? undefined : form.managerId,
              })}>
                Create User
              </Button>
            </div>
          </div>
          {users.map((u: any) => (
            <div key={u.id} className="flex items-center justify-between p-3 border rounded-lg">
              <div>
                <div className="font-semibold">{u.name}</div>
                <div className="text-sm text-muted-foreground">{u.email}</div>
              </div>
              <div className="flex items-center gap-3">
                <Badge variant="outline">{u.role}</Badge>
                <div className="flex gap-2">
                  <Button size="sm" variant="outline" onClick={() => updateRole.mutate({ id: u.id, role: 'employee' })}>Make Employee</Button>
                  <Button size="sm" variant="outline" onClick={() => updateRole.mutate({ id: u.id, role: 'manager' })}>Make Manager</Button>
                  <Button size="sm" onClick={() => updateRole.mutate({ id: u.id, role: 'admin' })}>Make Admin</Button>
                </div>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
