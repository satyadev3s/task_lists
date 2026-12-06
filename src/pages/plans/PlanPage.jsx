import { useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Calendar, Check, Pencil, Plus, Trash2 } from 'lucide-react';
import { useTasks } from '../../hooks/useTasks';
import PriorityBadge from '../../components/common/PriorityBadge';
import TaskFormModal from '../../components/tasks/TaskFormModal';
import ConfirmDialog from '../../components/common/ConfirmDialog';
import EmptyState from '../../components/common/EmptyState';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { PLAN_TYPE_LIST, TASK_PRIORITY_LIST } from '../../utils/constants';
import { formatDate, isTaskOverdue } from '../../utils/formatters';

function getTodayIso() {
  return new Date().toISOString().slice(0, 10);
}

export default function PlanPage() {
  const { planType = 'daily' } = useParams();
  const { tasks, loading, createTask, updateTask, deleteTask } = useTasks();

  const planMeta = useMemo(
    () =>
      PLAN_TYPE_LIST.find((p) => p.value === planType) || PLAN_TYPE_LIST[0],
    [planType]
  );

  const [quickTitle, setQuickTitle] = useState('');
  const [quickPriority, setQuickPriority] = useState('medium');
  const [quickDueDate, setQuickDueDate] = useState(getTodayIso());
  const [addingQuick, setAddingQuick] = useState(false);

  const [statusFilter, setStatusFilter] = useState('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [taskToDelete, setTaskToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const todayIso = getTodayIso();

  const planTasks = useMemo(() => {
    return tasks
      .filter((t) => (t.planType || 'daily') === planMeta.value)
      .sort((a, b) => {
        if (a.status === 'completed' && b.status !== 'completed') return 1;
        if (a.status !== 'completed' && b.status === 'completed') return -1;
        return (a.dueDate || '').localeCompare(b.dueDate || '');
      });
  }, [tasks, planMeta.value]);

  const filteredTasks = useMemo(() => {
    if (statusFilter === 'pending') {
      return planTasks.filter((t) => t.status !== 'completed');
    }
    if (statusFilter === 'completed') {
      return planTasks.filter((t) => t.status === 'completed');
    }
    return planTasks;
  }, [planTasks, statusFilter]);

  const completedCount = planTasks.filter(
    (t) => t.status === 'completed'
  ).length;
  const totalCount = planTasks.length;
  const pct =
    totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  const handleQuickAdd = async (event) => {
    event.preventDefault();
    if (!quickTitle.trim() || quickTitle.trim().length < 2) return;
    setAddingQuick(true);
    try {
      await createTask({
        title: quickTitle.trim(),
        priority: quickPriority,
        dueDate: quickDueDate || todayIso,
        planType: planMeta.value,
        status: 'todo',
      });
      setQuickTitle('');
    } finally {
      setAddingQuick(false);
    }
  };

  const toggleTaskComplete = async (task) => {
    const nextStatus = task.status === 'completed' ? 'todo' : 'completed';
    await updateTask(task.id, { status: nextStatus }, { silent: true });
  };

  const handleSubmitModal = async (payload) => {
    if (editingTask) {
      await updateTask(editingTask.id, payload);
    } else {
      await createTask({ ...payload, planType: planMeta.value });
    }
  };

  const handleConfirmDelete = async () => {
    if (!taskToDelete) return;
    setDeleting(true);
    try {
      await deleteTask(taskToDelete.id);
      setTaskToDelete(null);
    } finally {
      setDeleting(false);
    }
  };

  if (loading) {
    return <LoadingSpinner fullPage label={`Loading ${planMeta.label}...`} />;
  }

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      {/* Header + Inline Progress */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-[22px] font-semibold tracking-[-0.02em] text-slate-950">
              {planMeta.label}
            </h1>
            <span className="rounded-md border border-slate-200 bg-white px-2 py-0.5 text-xs font-medium text-slate-600 tabular-nums">
              {completedCount}/{totalCount}
            </span>
          </div>
          <p className="mt-1 text-[13px] text-slate-500">
            {planMeta.description}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="hidden w-28 sm:block">
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200/80">
              <div
                className="h-full rounded-full bg-blue-600 transition-all duration-300"
                style={{ width: `${pct}%` }}
              />
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setEditingTask(null);
              setModalOpen(true);
            }}
            className="inline-flex h-8 items-center justify-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 text-[13px] font-medium text-slate-700 transition-colors hover:bg-slate-50"
          >
            <Plus className="h-3.5 w-3.5" />
            Detailed
          </button>
        </div>
      </div>

      {/* Unified Quick-Add Composer */}
      <form
        onSubmit={handleQuickAdd}
        className="flex flex-col gap-2 rounded-lg border border-slate-200/90 bg-white p-2 shadow-[0_1px_2px_rgba(0,0,0,0.03)] focus-within:border-slate-400 sm:flex-row sm:items-center"
      >
        <input
          type="text"
          value={quickTitle}
          onChange={(e) => setQuickTitle(e.target.value)}
          placeholder={`Add a ${planMeta.shortLabel.toLowerCase()} task and press Enter...`}
          className="h-8 flex-1 bg-transparent px-2.5 text-[13px] text-slate-950 placeholder:text-slate-400 focus:outline-none"
        />
        <div className="flex items-center justify-end gap-1.5 border-t border-slate-100 pt-2 sm:border-t-0 sm:pt-0">
          <select
            aria-label="Quick add priority"
            value={quickPriority}
            onChange={(e) => setQuickPriority(e.target.value)}
            className="h-7 rounded border border-slate-200 bg-slate-50 px-2 text-xs font-medium text-slate-700 focus:outline-none"
          >
            {TASK_PRIORITY_LIST.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
          <input
            type="date"
            aria-label="Quick add due date"
            value={quickDueDate}
            onChange={(e) => setQuickDueDate(e.target.value)}
            className="h-7 rounded border border-slate-200 bg-slate-50 px-2 text-xs text-slate-700 focus:outline-none"
          />
          <button
            type="submit"
            disabled={addingQuick || quickTitle.trim().length < 2}
            className="inline-flex h-7 items-center gap-1 rounded bg-slate-900 px-3 text-xs font-medium text-white transition-colors hover:bg-slate-800 disabled:opacity-40"
          >
            Add
          </button>
        </div>
      </form>

      {/* Subtle Underline Filter Tabs */}
      <div className="flex items-center gap-5 border-b border-slate-200/80">
        {[
          { value: 'all', label: `All (${planTasks.length})` },
          {
            value: 'pending',
            label: `Active (${planTasks.length - completedCount})`,
          },
          { value: 'completed', label: `Completed (${completedCount})` },
        ].map((tab) => {
          const active = statusFilter === tab.value;
          return (
            <button
              key={tab.value}
              type="button"
              onClick={() => setStatusFilter(tab.value)}
              className={`relative pb-2.5 text-[13px] font-medium transition-colors ${
                active
                  ? 'text-slate-950'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              {tab.label}
              {active && (
                <span className="absolute bottom-0 left-0 right-0 h-[2px] rounded-full bg-slate-900" />
              )}
            </button>
          );
        })}
      </div>

      {/* Tactile Task List */}
      {filteredTasks.length === 0 ? (
        <EmptyState
          title={`No ${planMeta.shortLabel.toLowerCase()} tasks`}
          description={`Use the bar above to add your ${planMeta.shortLabel.toLowerCase()} goals and deadlines.`}
        />
      ) : (
        <div className="divide-y divide-slate-100 overflow-hidden rounded-lg border border-slate-200/80 bg-white">
          {filteredTasks.map((task) => {
            const isDone = task.status === 'completed';
            const overdue = isTaskOverdue(task, todayIso);

            return (
              <div
                key={task.id}
                className="group flex items-start justify-between gap-3 px-4 py-3 transition-colors hover:bg-slate-50/75"
              >
                <div className="flex min-w-0 flex-1 items-start gap-3">
                  <button
                    type="button"
                    onClick={() => toggleTaskComplete(task)}
                    aria-label={
                      isDone
                        ? `Mark "${task.title}" as incomplete`
                        : `Mark "${task.title}" as completed`
                    }
                    className={`mt-0.5 flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full border transition-colors ${
                      isDone
                        ? 'border-blue-600 bg-blue-600 text-white'
                        : 'border-slate-300 bg-white hover:border-slate-500'
                    }`}
                  >
                    {isDone && <Check className="h-3 w-3" strokeWidth={2.5} />}
                  </button>

                  <div className="min-w-0 flex-1">
                    <p
                      className={`text-[13.5px] font-medium leading-snug ${
                        isDone ? 'text-slate-400 line-through' : 'text-slate-900'
                      }`}
                    >
                      {task.title}
                    </p>
                    {task.description && (
                      <p className="mt-0.5 text-xs text-slate-500">
                        {task.description}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2.5">
                  <PriorityBadge priority={task.priority} />
                  <span
                    className={`hidden items-center gap-1 text-xs tabular-nums sm:inline-flex ${
                      overdue
                        ? 'font-medium text-red-600'
                        : 'text-slate-500'
                    }`}
                  >
                    <Calendar className="h-3 w-3" />
                    {formatDate(task.dueDate)}
                  </span>

                  <div className="flex items-center gap-0.5 opacity-100 transition-opacity sm:opacity-0 sm:group-hover:opacity-100">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingTask(task);
                        setModalOpen(true);
                      }}
                      aria-label={`Edit ${task.title}`}
                      className="rounded p-1 text-slate-400 hover:bg-slate-200/60 hover:text-slate-700"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setTaskToDelete(task)}
                      aria-label={`Delete ${task.title}`}
                      className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <TaskFormModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onSubmit={handleSubmitModal}
        initialTask={editingTask}
        defaultPlanType={planMeta.value}
      />

      <ConfirmDialog
        isOpen={Boolean(taskToDelete)}
        onClose={() => setTaskToDelete(null)}
        onConfirm={handleConfirmDelete}
        loading={deleting}
        title="Delete task"
        description={`Are you sure you want to delete "${taskToDelete?.title}"?`}
      />
    </div>
  );
}
