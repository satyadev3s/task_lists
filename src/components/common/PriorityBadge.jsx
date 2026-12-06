const PRIORITY_CONFIG = {
  urgent: {
    label: 'Urgent',
    bg: 'bg-[#FEE2E2]',
    text: 'text-[#991B1B]',
    dot: 'bg-[#DC2626]',
  },
  high: {
    label: 'High',
    bg: 'bg-[#FEF3C7]',
    text: 'text-[#92400E]',
    dot: 'bg-[#D97706]',
  },
  medium: {
    label: 'Medium',
    bg: 'bg-[#DBEAFE]',
    text: 'text-[#1E40AF]',
    dot: 'bg-[#2563EB]',
  },
  low: {
    label: 'Low',
    bg: 'bg-[#F1F5F9]',
    text: 'text-[#334155]',
    dot: 'bg-[#64748B]',
  },
};

export default function PriorityBadge({ priority = 'medium' }) {
  const cfg = PRIORITY_CONFIG[priority] || PRIORITY_CONFIG.medium;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-xs font-medium leading-5 ${cfg.bg} ${cfg.text}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${cfg.dot}`} />
      {cfg.label}
    </span>
  );
}
