export const TASK_STATUSES = {
  TODO: 'todo',
  IN_PROGRESS: 'in_progress',
  COMPLETED: 'completed',
};

export const TASK_STATUS_LIST = [
  { value: TASK_STATUSES.TODO, label: 'Todo' },
  { value: TASK_STATUSES.IN_PROGRESS, label: 'In Progress' },
  { value: TASK_STATUSES.COMPLETED, label: 'Completed' },
];

export const TASK_PRIORITIES = {
  LOW: 'low',
  MEDIUM: 'medium',
  HIGH: 'high',
  URGENT: 'urgent',
};

export const TASK_PRIORITY_LIST = [
  { value: TASK_PRIORITIES.URGENT, label: 'Urgent' },
  { value: TASK_PRIORITIES.HIGH, label: 'High' },
  { value: TASK_PRIORITIES.MEDIUM, label: 'Medium' },
  { value: TASK_PRIORITIES.LOW, label: 'Low' },
];

export const PLAN_TYPES = {
  DAILY: 'daily',
  WEEKLY: 'weekly',
  MONTHLY: 'monthly',
  YEARLY: 'yearly',
};

export const PLAN_TYPE_LIST = [
  {
    value: PLAN_TYPES.DAILY,
    label: 'Daily Plan',
    shortLabel: 'Daily',
    description: 'Focus tasks and habits for today',
  },
  {
    value: PLAN_TYPES.WEEKLY,
    label: 'Weekly Plan',
    shortLabel: 'Weekly',
    description: 'Key deliverables and priorities for this week',
  },
  {
    value: PLAN_TYPES.MONTHLY,
    label: 'Monthly Plan',
    shortLabel: 'Monthly',
    description: 'Milestones and targets for this month',
  },
  {
    value: PLAN_TYPES.YEARLY,
    label: 'Yearly Plan',
    shortLabel: 'Yearly',
    description: 'Long-term goals and annual objectives',
  },
];

export const MEMBER_ROLES = [
  'Personal Planner',
  'Product Lead',
  'Software Engineer',
  'Designer',
  'Student',
];
