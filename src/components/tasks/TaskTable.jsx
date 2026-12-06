import { Pencil, Trash2 } from 'lucide-react';
import PriorityBadge from '../common/PriorityBadge';
import StatusBadge from '../common/StatusBadge';
import { formatDate, isTaskOverdue } from '../../utils/formatters';
import { TASK_STATUS_LIST } from '../../utils/constants';

const PLAN_LABELS = {
  daily: 'Daily',
  weekly: 'Weekly',
  monthly: 'Monthly',
  yearly: 'Yearly',
};

export default function TaskTable({
  tasks,
  onEdit,
  onDelete,
  onStatusChange,
}) {
  const todayIso = new Date().toISOString().slice(0, 10);

  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-left">
        <thead>
          <tr className="border-b border-slate-200 text-xs font-medium text-slate-500">
            <th className="py-3 pl-5 pr-4">Task</th>
            <th className="px-4 py-3">Plan</th>
            <th className="px-4 py-3">Priority</th>
            <th className="px-4 py-3">Status</th>
            <th className="px-4 py-3">Due date</th>
            <th className="py-3 pl-4 pr-5 text-right">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 text-sm">
          {tasks.map((task) => {
            const overdue = isTaskOverdue(task, todayIso);

            return (
              <tr
                key={task.id}
                className="group transition-colors hover:bg-slate-50/75"
              >
                <td className="max-w-md py-3.5 pl-5 pr-4 align-top">
                  <div
                    className={`font-medium ${
                      task.status === 'completed'
                        ? 'text-slate-400 line-through'
                        : 'text-slate-900'
                    }`}
                  >
                    {task.title}
                  </div>
                  {task.description && (
                    <p className="mt-0.5 line-clamp-1 text-xs text-slate-500">
                      {task.description}
                    </p>
                  )}
                </td>
                <td className="whitespace-nowrap px-4 py-3.5 align-middle">
                  <span className="inline-flex items-center rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
                    {PLAN_LABELS[task.planType] || 'Daily'}
                  </span>
                </td>
                <td className="whitespace-nowrap px-4 py-3.5 align-middle">
                  <PriorityBadge priority={task.priority} />
                </td>
                <td className="whitespace-nowrap px-4 py-3.5 align-middle">
                  {onStatusChange ? (
                    <select
                      aria-label={`Change status for ${task.title}`}
                      value={task.status}
                      onChange={(e) => onStatusChange(task.id, e.target.value)}
                      className="h-7 rounded-md border border-slate-200 bg-white px-2 text-xs font-medium text-slate-700 focus:border-blue-600 focus:outline-none"
                    >
                      {TASK_STATUS_LIST.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <StatusBadge status={task.status} />
                  )}
                </td>
                <td className="whitespace-nowrap px-4 py-3.5 align-middle tabular-nums">
                  <span
                    className={`text-xs ${
                      overdue
                        ? 'font-medium text-red-600'
                        : 'text-slate-600'
                    }`}
                  >
                    {formatDate(task.dueDate)}
                    {overdue ? ' · Overdue' : ''}
                  </span>
                </td>
                <td className="whitespace-nowrap py-3.5 pl-4 pr-5 text-right align-middle">
                  <div className="inline-flex items-center justify-end gap-1">
                    <button
                      type="button"
                      onClick={() => onEdit(task)}
                      aria-label={`Edit ${task.title}`}
                      className="rounded-md p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(task)}
                      aria-label={`Delete ${task.title}`}
                      className="rounded-md p-1.5 text-slate-400 transition-colors hover:bg-red-50 hover:text-red-600"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
