import { CheckIcon } from '@heroicons/react/24/solid';
import { cn } from '@/lib/utils';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';

export interface StepperStep {
  id: string;
  name: string;
  avatar?: string;
  status: 'completed' | 'current' | 'pending';
  timestamp?: string;
}

interface StepperProps {
  steps: StepperStep[];
}

export function Stepper({ steps }: StepperProps) {
  return (
    <nav className="flex items-center justify-between">
      {steps.map((step, idx) => (
        <div key={step.id} className="flex items-center">
          <div className="flex flex-col items-center gap-2">
            <div className="relative">
              {step.status === 'completed' ? (
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary">
                  <CheckIcon className="h-5 w-5 text-primary-foreground" />
                </div>
              ) : (
                <Avatar className={cn(
                  "h-10 w-10 border-2",
                  step.status === 'current' && "border-primary ring-4 ring-primary/20",
                  step.status === 'pending' && "border-muted opacity-50"
                )}>
                  <AvatarImage src={step.avatar} />
                  <AvatarFallback className="text-xs">
                    {step.name.split(' ').map(n => n[0]).join('').toUpperCase()}
                  </AvatarFallback>
                </Avatar>
              )}
            </div>
            <div className="text-center">
              <div className={cn(
                "text-sm font-medium",
                step.status === 'completed' && "text-primary",
                step.status === 'current' && "text-foreground",
                step.status === 'pending' && "text-muted-foreground"
              )}>
                {step.name}
              </div>
              {step.timestamp && (
                <div className="text-xs text-muted-foreground">{step.timestamp}</div>
              )}
            </div>
          </div>
          
          {idx < steps.length - 1 && (
            <div className={cn(
              "mx-4 h-0.5 w-16 rounded",
              step.status === 'completed' ? "bg-primary" : "bg-muted"
            )} />
          )}
        </div>
      ))}
    </nav>
  );
}
