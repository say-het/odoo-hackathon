import { CheckCircleIcon, ClockIcon, XCircleIcon, ExclamationCircleIcon } from '@heroicons/react/24/solid';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

type Status = 'approved' | 'pending' | 'rejected' | 'draft' | 'submitted';

interface ApprovalChipProps {
  status: Status;
  className?: string;
}

const statusConfig = {
  approved: {
    label: 'Approved',
    icon: CheckCircleIcon,
    className: 'bg-green-500/10 text-green-600 dark:text-green-400 border-green-500/20',
  },
  pending: {
    label: 'Pending',
    icon: ClockIcon,
    className: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20',
  },
  rejected: {
    label: 'Rejected',
    icon: XCircleIcon,
    className: 'bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/20',
  },
  draft: {
    label: 'Draft',
    icon: ExclamationCircleIcon,
    className: 'bg-gray-500/10 text-gray-600 dark:text-gray-400 border-gray-500/20',
  },
  submitted: {
    label: 'Submitted',
    icon: ClockIcon,
    className: 'bg-blue-500/10 text-blue-600 dark:text-blue-400 border-blue-500/20',
  },
};

export function ApprovalChip({ status, className }: ApprovalChipProps) {
  const config = statusConfig[status];
  const Icon = config.icon;

  return (
    <Badge 
      variant="outline" 
      className={cn('flex items-center gap-1.5 border', config.className, className)}
      data-testid={`chip-status-${status}`}
    >
      <Icon className="h-3.5 w-3.5" />
      <span className="font-medium">{config.label}</span>
    </Badge>
  );
}
