import { ApprovalChip } from '../ApprovalChip';

export default function ApprovalChipExample() {
  return (
    <div className="flex flex-wrap gap-3 p-6">
      <ApprovalChip status="approved" />
      <ApprovalChip status="pending" />
      <ApprovalChip status="rejected" />
      <ApprovalChip status="draft" />
      <ApprovalChip status="submitted" />
    </div>
  );
}
