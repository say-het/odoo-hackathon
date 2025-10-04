import { useState } from 'react';
import { motion } from 'framer-motion';
import { 
  CheckIcon, 
  XMarkIcon, 
  ArrowUpCircleIcon,
  ArrowUturnLeftIcon,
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

// todo: remove mock functionality
const mockApprovals = [
  {
    id: '1',
    subject: 'Q4 Marketing Campaign Expenses',
    owner: { name: 'Sarah Johnson', email: 'sarah@company.com', avatar: '' },
    category: 'Marketing',
    amount: 3250.00,
    currency: 'EUR',
    companyCurrency: 'USD',
    convertedAmount: 3575.50,
    conversionRate: 1.10,
    status: 'pending' as const,
    createdAt: '2h ago',
    receipt: 'https://images.unsplash.com/photo-1554224155-6726b3ff858f?w=400',
  },
  {
    id: '2',
    subject: 'Team Building Event',
    owner: { name: 'Mike Chen', email: 'mike@company.com', avatar: '' },
    category: 'Team Events',
    amount: 1850.00,
    currency: 'USD',
    companyCurrency: 'USD',
    convertedAmount: 1850.00,
    conversionRate: 1.00,
    status: 'pending' as const,
    createdAt: '5h ago',
    receipt: 'https://images.unsplash.com/photo-1511578314322-379afb476865?w=400',
  },
  {
    id: '3',
    subject: 'Client Dinner - Tokyo',
    owner: { name: 'Emily Davis', email: 'emily@company.com', avatar: '' },
    category: 'Entertainment',
    amount: 45000,
    currency: 'JPY',
    companyCurrency: 'USD',
    convertedAmount: 305.42,
    conversionRate: 0.0068,
    status: 'pending' as const,
    createdAt: '1d ago',
    receipt: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=400',
  },
];

const mockSteps = [
  { id: '1', name: 'Manager', status: 'current' as const },
  { id: '2', name: 'Finance', status: 'pending' as const },
  { id: '3', name: 'CFO', status: 'pending' as const },
];

const mockLogs = [
  { action: 'Submitted', user: 'Sarah Johnson', timestamp: '2 hours ago' },
  { action: 'Auto-assigned to Manager', user: 'System', timestamp: '2 hours ago' },
];

export default function ManagerApprovals() {
  const [selectedApproval, setSelectedApproval] = useState(mockApprovals[0]);
  const [comment, setComment] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredApprovals = mockApprovals.filter(a => 
    a.subject.toLowerCase().includes(searchQuery.toLowerCase()) ||
    a.owner.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleApprove = () => {
    console.log('Approved with comment:', comment);
    setComment('');
  };

  const handleReject = () => {
    console.log('Rejected with comment:', comment);
    setComment('');
  };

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
            {filteredApprovals.map((approval) => (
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
                          <AvatarImage src={approval.owner.avatar} />
                          <AvatarFallback className="text-xs">
                            {approval.owner.name.split(' ').map(n => n[0]).join('')}
                          </AvatarFallback>
                        </Avatar>
                        <div className="flex-1 min-w-0">
                          <h3 className="font-semibold text-sm truncate">{approval.subject}</h3>
                          <p className="text-xs text-muted-foreground truncate">{approval.owner.name}</p>
                        </div>
                      </div>
                      <ApprovalChip status={approval.status} />
                    </div>
                    
                    <div className="flex items-center justify-between text-sm">
                      <Badge variant="outline">{approval.category}</Badge>
                      <div className="text-right">
                        <div className="font-mono font-semibold">
                          ${approval.convertedAmount.toLocaleString()}
                        </div>
                        <div className="text-xs text-muted-foreground">{approval.createdAt}</div>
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
              <span className="text-sm">{selectedApproval.createdAt}</span>
            </div>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Amount Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Original Amount:</span>
                <span className="font-mono font-semibold">
                  {selectedApproval.amount.toLocaleString()} {selectedApproval.currency}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Conversion Rate:</span>
                <span className="font-mono">{selectedApproval.conversionRate}</span>
              </div>
              <div className="flex justify-between text-lg border-t pt-3">
                <span className="font-medium">Total (Company Currency):</span>
                <span className="font-mono font-bold text-primary">
                  ${selectedApproval.convertedAmount.toLocaleString()} {selectedApproval.companyCurrency}
                </span>
              </div>
              <div className="flex gap-2">
                <Badge>{selectedApproval.category}</Badge>
                <ApprovalChip status={selectedApproval.status} />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Receipt</CardTitle>
            </CardHeader>
            <CardContent>
              <img
                src={selectedApproval.receipt}
                alt="Receipt"
                className="w-full h-64 object-cover rounded-lg"
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Approval Chain</CardTitle>
            </CardHeader>
            <CardContent>
              <Stepper steps={mockSteps} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Activity Log</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {mockLogs.map((log, idx) => (
                  <div key={idx} className="flex gap-3 text-sm">
                    <div className="flex-1">
                      <span className="font-medium">{log.action}</span>
                      <span className="text-muted-foreground"> by {log.user}</span>
                    </div>
                    <span className="text-muted-foreground text-xs">{log.timestamp}</span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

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
                  className="border-destructive/20 text-destructive hover:bg-destructive/10"
                  data-testid="button-reject"
                >
                  <XMarkIcon className="h-4 w-4 mr-2" />
                  Reject
                </Button>
                <Button
                  onClick={handleApprove}
                  data-testid="button-approve"
                >
                  <CheckIcon className="h-4 w-4 mr-2" />
                  Approve
                </Button>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <Button variant="outline" data-testid="button-escalate">
                  <ArrowUpCircleIcon className="h-4 w-4 mr-2" />
                  Escalate
                </Button>
                <Button variant="outline" data-testid="button-undo">
                  <ArrowUturnLeftIcon className="h-4 w-4 mr-2" />
                  Undo Last
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
