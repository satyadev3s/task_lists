import { useEffect, useState } from 'react';
import Modal from '../common/Modal';
import {
  PLAN_TYPE_LIST,
  TASK_PRIORITY_LIST,
  TASK_STATUS_LIST,
} from '../../utils/constants';

function getTodayIso() {
  return new Date().toISOString().slice(0, 10);
}

export default function TaskFormModal({
  isOpen,
  onClose,
  onSubmit,
  initialTask = null,
  defaultStatus = 'todo',
  defaultPlanType = 'daily',
  defaultDueDate = '',
}) {
  const [form, setForm] = useState({
    title: '',
    description: '',
    priority: 'medium',
    status: defaultStatus,
    planType: defaultPlanType,
    dueDate: defaultDueDate || getTodayIso(),
  });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    if (initialTask) {
      setForm({
        title: initialTask.title || '',
        description: initialTask.description || '',
        priority: initialTask.priority || 'medium',
        status: initialTask.status || 'todo',
        planType: initialTask.planType || 'daily',
        dueDate: initialTask.dueDate || getTodayIso(),
      });
    } else {
      setForm({
        title: '',
        description: '',
        priority: 'medium',
        status: defaultStatus,
        planType: defaultPlanType,
        dueDate: defaultDueDate || getTodayIso(),
      });
    }
    setErrors({});
  }, [isOpen, initialTask, defaultStatus, defaultPlanType, defaultDueDate]);

  const validate = () => {
    const nextErrors = {};
    if (!form.title.trim()) {
      nextErrors.title = 'Task title is required.';
    } else if (form.title.trim().length < 2) {
      nextErrors.title = 'Title must be at least 2 characters.';
    }
    if (!form.dueDate) {
      nextErrors.dueDate = 'Please select a due date.';
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!validate()) return;
    setSubmitting(true);
    try {
      await onSubmit({
        ...form,
        title: form.title.trim(),
        description: form.description.trim(),
      });
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={initialTask ? 'Edit task' : 'Add to-do'}
      description={
        initialTask
          ? 'Update task details, plan timeframe, or due date.'
          : 'Add a task to your Daily, Weekly, Monthly, or Yearly plan.'
      }
      size="md"
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div>
          <label
            htmlFor="task-title"
            className="block text-sm font-medium text-slate-700"
          >
            Task title
          </label>
          <input
            id="task-title"
            type="text"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            placeholder="e.g., Review weekly budget or finish project module"
            className={`mt-1.5 h-10 w-full rounded-lg border px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 ${
              errors.title
                ? 'border-red-400 focus:border-red-500 focus:ring-red-500/15'
                : 'border-slate-200 focus:border-blue-600 focus:ring-blue-600/15'
            }`}
          />
          {errors.title && (
            <p className="mt-1 text-xs text-red-600">{errors.title}</p>
          )}
        </div>

        <div>
          <label
            htmlFor="task-desc"
            className="block text-sm font-medium text-slate-700"
          >
            Notes
          </label>
          <textarea
            id="task-desc"
            rows={3}
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            placeholder="Optional details or checklist notes..."
            className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="task-plan"
              className="block text-sm font-medium text-slate-700"
            >
              Plan
            </label>
            <select
              id="task-plan"
              value={form.planType}
              onChange={(e) => setForm({ ...form, planType: e.target.value })}
              className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
            >
              {PLAN_TYPE_LIST.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="task-due"
              className="block text-sm font-medium text-slate-700"
            >
              Due date
            </label>
            <input
              id="task-due"
              type="date"
              value={form.dueDate}
              onChange={(e) => setForm({ ...form, dueDate: e.target.value })}
              className={`mt-1.5 h-10 w-full rounded-lg border px-3 text-sm text-slate-900 focus:outline-none focus:ring-2 ${
                errors.dueDate
                  ? 'border-red-400 focus:border-red-500 focus:ring-red-500/15'
                  : 'border-slate-200 focus:border-blue-600 focus:ring-blue-600/15'
              }`}
            />
            {errors.dueDate && (
              <p className="mt-1 text-xs text-red-600">{errors.dueDate}</p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="task-priority"
              className="block text-sm font-medium text-slate-700"
            >
              Priority
            </label>
            <select
              id="task-priority"
              value={form.priority}
              onChange={(e) => setForm({ ...form, priority: e.target.value })}
              className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
            >
              {TASK_PRIORITY_LIST.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="task-status"
              className="block text-sm font-medium text-slate-700"
            >
              Status
            </label>
            <select
              id="task-status"
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value })}
              className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/15"
            >
              {TASK_STATUS_LIST.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-4">
          <button
            type="button"
            onClick={onClose}
            className="h-9 rounded-lg border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="h-9 rounded-lg bg-blue-600 px-4 text-sm font-medium text-white transition-colors hover:bg-blue-700 disabled:opacity-50"
          >
            {submitting
              ? 'Saving...'
              : initialTask
              ? 'Save changes'
              : 'Add to-do'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
