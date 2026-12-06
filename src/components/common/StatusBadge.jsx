const STATUS_CONFIG = {
  todo: {
    label: 'Todo',
    bg: 'bg-[#F1F5F9]',
    text: 'text-[#334155]',
  },
  in_progress: {
    label: 'In Progress',
    bg: 'bg-[#E0E7FF]',
    text: 'text-[#3730A3]',
  },
  completed: {
    label: 'Completed',
    bg: 'bg-[#DCFCE7]',
    text: 'text-[#166534]',
  },
  active: {
    label: 'Active',
    bg: 'bg-[#DCFCE7]',
    text: 'text-[#166534]',
  },
  away: {
    label: 'Away',
    bg: 'bg-[#FEF3C7]',
    text: 'text-[#92400E]',
  },
  offline: {
    label: 'Offline',
    bg: 'bg-[#F1F5F9]',
    text: 'text-[#475569]',
  },
  on_hold: {
    label: 'On Hold',
    bg: 'bg-[#FEF3C7]',
    text: 'text-[#92400E]',
  },
};

export default function StatusBadge({ status = 'todo' }) {
  const cfg = STATUS_CONFIG[status] || STATUS_CONFIG.todo;
  return (
    <span
      className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium leading-5 ${cfg.bg} ${cfg.text}`}
    >
      {cfg.label}
    </span>
  );
}
