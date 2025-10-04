import { Stepper } from '../Stepper';

export default function StepperExample() {
  const steps = [
    { id: '1', name: 'Manager', status: 'completed' as const, timestamp: '2h ago' },
    { id: '2', name: 'Finance', status: 'current' as const },
    { id: '3', name: 'CFO', status: 'pending' as const },
  ];

  return (
    <div className="p-6">
      <Stepper steps={steps} />
    </div>
  );
}
