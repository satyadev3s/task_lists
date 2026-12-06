import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { useTasks } from '../../hooks/useTasks';
import PriorityBadge from '../../components/common/PriorityBadge';
import StatusBadge from '../../components/common/StatusBadge';
import TaskFormModal from '../../components/tasks/TaskFormModal';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { formatDate } from '../../utils/formatters';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

function toIsoDate(year, month, day) {
  const m = String(month + 1).padStart(2, '0');
  const d = String(day).padStart(2, '0');
  return `${year}-${m}-${d}`;
}

export default function CalendarPage() {
  const { tasks, loading, createTask, updateTask } = useTasks();

  const todayIso = new Date().toISOString().slice(0, 10);
  const now = new Date();

  const [currentMonth, setCurrentMonth] = useState(
    () => new Date(now.getFullYear(), now.getMonth(), 1)
  );
  const [selectedDate, setSelectedDate] = useState(todayIso);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);

  const tasksByDate = useMemo(() => {
    const map = {};
    tasks.forEach((task) => {
      if (!task.dueDate) return;
      if (!map[task.dueDate]) map[task.dueDate] = [];
      map[task.dueDate].push(task);
    });
    return map;
  }, [tasks]);

  const year = currentMonth.getFullYear();
  const month = currentMonth.getMonth();

  const calendarDays = useMemo(() => {
    const firstDayOfMonth = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const prevMonthDays = new Date(year, month, 0).getDate();

    const cells = [];
    for (let i = firstDayOfMonth - 1; i >= 0; i -= 1) {
      const dayNum = prevMonthDays - i;
      const d = new Date(year, month - 1, dayNum);
      cells.push({
        iso: toIsoDate(d.getFullYear(), d.getMonth(), d.getDate()),
        dayNumber: dayNum,
        inCurrentMonth: false,
      });
    }

    for (let d = 1; d <= daysInMonth; d += 1) {
      cells.push({
        iso: toIsoDate(year, month, d),
        dayNumber: d,
        inCurrentMonth: true,
      });
    }

    const trailing = (7 - (cells.length % 7)) % 7;
    for (let i = 1; i <= trailing; i += 1) {
      const d = new Date(year, month + 1, i);
      cells.push({
        iso: toIsoDate(d.getFullYear(), d.getMonth(), d.getDate()),
        dayNumber: i,
        inCurrentMonth: false,
      });
    }
    return cells;
  }, [year, month]);

  const monthLabel = currentMonth.toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric',
  });

  const selectedDayTasks = tasksByDate[selectedDate] || [];

  const goToPrevMonth = () => {
    setCurrentMonth(new Date(year, month - 1, 1));
  };

  const goToNextMonth = () => {
    setCurrentMonth(new Date(year, month + 1, 1));
  };

  const goToToday = () => {
    const t = new Date();
    setCurrentMonth(new Date(t.getFullYear(), t.getMonth(), 1));
    setSelectedDate(t.toISOString().slice(0, 10));
  };

  const handleSubmitTask = async (payload) => {
    if (editingTask) {
      await updateTask(editingTask.id, payload);
    } else {
      await createTask(payload);
    }
  };

  if (loading) {
    return <LoadingSpinner fullPage label="Loading calendar..." />;
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Calendar
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            View scheduled tasks and plan deadlines by month.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={goToToday}
            className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Today
          </button>
          <div className="inline-flex items-center rounded-lg border border-slate-200 bg-white">
            <button
              type="button"
              onClick={goToPrevMonth}
              aria-label="Previous month"
              className="inline-flex h-9 w-9 items-center justify-center border-r border-slate-200 text-slate-600 hover:bg-slate-50"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="min-w-[140px] px-3 text-center text-sm font-semibold text-slate-900">
              {monthLabel}
            </span>
            <button
              type="button"
              onClick={goToNextMonth}
              aria-label="Next month"
              className="inline-flex h-9 w-9 items-center justify-center border-l border-slate-200 text-slate-600 hover:bg-slate-50"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-4">
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white xl:col-span-3">
          <div className="grid grid-cols-7 border-b border-slate-200 bg-slate-50">
            {WEEKDAYS.map((day) => (
              <div
                key={day}
                className="px-2 py-2.5 text-center text-xs font-medium text-slate-500"
              >
                {day}
              </div>
            ))}
          </div>

          <div className="grid grid-cols-7 divide-x divide-y divide-slate-100">
            {calendarDays.map((cell) => {
              const dayTasks = tasksByDate[cell.iso] || [];
              const isSelected = cell.iso === selectedDate;
              const isToday = cell.iso === todayIso;

              return (
                <button
                  key={cell.iso}
                  type="button"
                  onClick={() => setSelectedDate(cell.iso)}
                  className={`flex min-h-[96px] flex-col items-stretch p-2 text-left transition-colors sm:min-h-[110px] ${
                    isSelected
                      ? 'bg-blue-50/70 ring-1 ring-inset ring-blue-500'
                      : cell.inCurrentMonth
                      ? 'bg-white hover:bg-slate-50'
                      : 'bg-slate-50/50 text-slate-400 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-medium tabular-nums ${
                        isToday
                          ? 'bg-blue-600 text-white'
                          : cell.inCurrentMonth
                          ? 'text-slate-900'
                          : 'text-slate-400'
                      }`}
                    >
                      {cell.dayNumber}
                    </span>
                    {dayTasks.length > 0 && (
                      <span className="text-[11px] font-medium text-slate-400 tabular-nums sm:hidden">
                        {dayTasks.length}
                      </span>
                    )}
                  </div>

                  <div className="mt-1.5 hidden space-y-1 sm:block">
                    {dayTasks.slice(0, 2).map((task) => (
                      <div
                        key={task.id}
                        className={`truncate rounded px-1.5 py-0.5 text-[11px] font-medium ${
                          task.status === 'completed'
                            ? 'bg-emerald-50 text-emerald-700'
                            : task.priority === 'urgent'
                            ? 'bg-red-50 text-red-700'
                            : 'bg-blue-50 text-blue-700'
                        }`}
                      >
                        {task.title}
                      </div>
                    ))}
                    {dayTasks.length > 2 && (
                      <div className="px-1 text-[11px] font-medium text-slate-500 tabular-nums">
                        +{dayTasks.length - 2} more
                      </div>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <aside className="flex flex-col rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3.5">
            <div>
              <p className="text-xs font-medium text-slate-500">Selected date</p>
              <h2 className="mt-0.5 text-base font-semibold text-slate-900">
                {formatDate(selectedDate)}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => {
                setEditingTask(null);
                setModalOpen(true);
              }}
              aria-label="Add task on selected date"
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-4 flex-1 space-y-3">
            {selectedDayTasks.length === 0 ? (
              <div className="rounded-lg border border-dashed border-slate-200 px-4 py-8 text-center">
                <p className="text-sm text-slate-500">
                  No tasks due on this date.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setEditingTask(null);
                    setModalOpen(true);
                  }}
                  className="mt-3 text-xs font-medium text-blue-600 hover:text-blue-700"
                >
                  + Schedule a task
                </button>
              </div>
            ) : (
              selectedDayTasks.map((task) => (
                <button
                  key={task.id}
                  type="button"
                  onClick={() => {
                    setEditingTask(task);
                    setModalOpen(true);
                  }}
                  className="w-full rounded-lg border border-slate-200 p-3 text-left transition-colors hover:border-slate-300 hover:bg-slate-50"
                >
                  <div className="flex items-center justify-between gap-2">
                    <PriorityBadge priority={task.priority} />
                    <StatusBadge status={task.status} />
                  </div>
                  <p className="mt-2 text-sm font-medium text-slate-900">
                    {task.title}
                  </p>
                  <p className="mt-1 text-xs capitalize text-slate-500">
                    {task.planType || 'daily'} plan
                  </p>
                </button>
              ))
            )}
          </div>
        </aside>
      </div>

      <TaskFormModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onSubmit={handleSubmitTask}
        initialTask={editingTask}
        defaultDueDate={selectedDate}
      />
    </div>
  );
}
