import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  CalendarRange,
  Check,
  CircleCheck,
  Clock3,
  Plus,
  Sun,
  Target,
} from 'lucide-react';
import { useTasks } from '../../hooks/useTasks';
import { dashboardService } from '../../services/dashboardService';
import TaskCompletionChart from '../../components/dashboard/TaskCompletionChart';
import PriorityBadge from '../../components/common/PriorityBadge';
import StatusBadge from '../../components/common/StatusBadge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import TaskFormModal from '../../components/tasks/TaskFormModal';
import {
  formatShortDate,
  getDaysRemainingLabel,
  isTaskOverdue,
} from '../../utils/formatters';
import { PLAN_TYPE_LIST } from '../../utils/constants';

const PLAN_ICONS = {
  daily: Sun,
  weekly: CalendarDays,
  monthly: CalendarRange,
  yearly: Target,
};

export default function DashboardPage() {
  const { tasks, stats, loading, error, fetchAllData, createTask } = useTasks();
  const [createOpen, setCreateOpen] = useState(false);
  const [weeklyChart, setWeeklyChart] = useState([]);

  useEffect(() => {
    let active = true;
    dashboardService
      .getStats()
      .then((data) => {
        if (active && Array.isArray(data?.weeklyChart)) {
          setWeeklyChart(data.weeklyChart);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [tasks.length, stats.completed]);

  const todayIso = new Date().toISOString().slice(0, 10);
  const dateLabel = new Intl.DateTimeFormat('en', {
    weekday: 'long', month: 'long', day: 'numeric',
  }).format(new Date());

  const recentTasks = useMemo(
    () => [...tasks]
      .sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''))
      .slice(0, 5),
    [tasks]
  );

  const upcomingDeadlines = useMemo(
    () => tasks
      .filter((task) => task.status !== 'completed' && task.dueDate)
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
      .slice(0, 5),
    [tasks]
  );

  const planBreakdown = useMemo(
    () => PLAN_TYPE_LIST.map((plan) => {
      const planTasks = tasks.filter((task) => (task.planType || 'daily') === plan.value);
      const completed = planTasks.filter((task) => task.status === 'completed').length;
      const total = planTasks.length;
      return {
        ...plan,
        total,
        completed,
        pct: total > 0 ? Math.round((completed / total) * 100) : 0,
        active: total - completed,
      };
    }),
    [tasks]
  );

  if (loading) return <LoadingSpinner fullPage label="Loading workspace overview..." />;

  return (
    <div className="dashboard-view">
      <header className="dashboard-heading">
        <div>
          <p className="dashboard-date">{dateLabel}</p>
          <h1>Make room for good work.</h1>
          <p className="dashboard-intro">
            Your plans, progress, and the next things worth your attention.
          </p>
        </div>
        <button type="button" onClick={() => setCreateOpen(true)} className="dashboard-add">
          <Plus size={17} strokeWidth={2} />
          Add a task
        </button>
      </header>

      {error && (
        <div className="dashboard-error" role="alert">
          <span>{error}</span>
          <button type="button" onClick={fetchAllData}>Try again</button>
        </div>
      )}

      <section className="dashboard-hero" aria-label="Workspace progress">
        <div className="dashboard-hero-copy">
          <span className="dashboard-eyebrow"><span /> YOUR WORKSPACE</span>
          <h2>{stats.overdue > 0 ? 'A few things need your attention.' : 'Small steps add up.'}</h2>
          <p>
            {stats.overdue > 0
              ? `${stats.overdue} overdue ${stats.overdue === 1 ? 'task is' : 'tasks are'} ready for a fresh look.`
              : stats.pending > 0
                ? `${stats.pending} active ${stats.pending === 1 ? 'task is' : 'tasks are'} moving across your plans.`
                : 'A fresh start is a good place to begin. Add a task to shape your day.'}
          </p>
          <button type="button" onClick={() => setCreateOpen(true)} className="dashboard-hero-action">
            Plan your next step <ArrowRight size={16} />
          </button>
        </div>
        <div className="dashboard-hero-progress" style={{ '--progress': `${stats.completionRate}%` }}>
          <div className="dashboard-progress-ring">
            <div>
              <strong>{stats.completionRate}%</strong>
              <span>completed</span>
            </div>
          </div>
          <span className="dashboard-progress-note">
            <CircleCheck size={15} /> {stats.completed} of {stats.total} tasks finished
          </span>
        </div>
        <div className="dashboard-hero-mark" aria-hidden="true">
          <span /><span /><span />
        </div>
      </section>

      <section className="dashboard-metrics" aria-label="Task summary">
        <div><span>All tasks</span><strong>{stats.total}</strong><small>Across every plan</small></div>
        <div><span>Completed</span><strong>{stats.completed}</strong><small>Nice work, keep going</small></div>
        <div><span>In progress</span><strong>{stats.pending}</strong><small>Still on your list</small></div>
        <div className={stats.overdue > 0 ? 'is-overdue' : ''}><span>Overdue</span><strong>{stats.overdue}</strong><small>{stats.overdue > 0 ? 'Ready for a reset' : 'You’re on track'}</small></div>
      </section>

      <section className="dashboard-section">
        <div className="dashboard-section-heading">
          <div>
            <span className="dashboard-kicker">PLAN BY HORIZON</span>
            <h2>Keep the big picture close</h2>
          </div>
          <Link to="/tasks" className="dashboard-text-link">See all tasks <ArrowUpRight size={15} /></Link>
        </div>
        <div className="dashboard-plans">
          {planBreakdown.map((plan) => {
            const Icon = PLAN_ICONS[plan.value] || Sun;
            return (
              <Link key={plan.value} to={`/plans/${plan.value}`} className={`dashboard-plan dashboard-plan-${plan.value}`}>
                <div className="dashboard-plan-top">
                  <span className="dashboard-plan-icon"><Icon size={19} strokeWidth={1.7} /></span>
                  <ArrowUpRight size={16} className="dashboard-plan-arrow" />
                </div>
                <span className="dashboard-plan-title">{plan.label}</span>
                <span className="dashboard-plan-count">{plan.active} <span>{plan.active === 1 ? 'task' : 'tasks'} to go</span></span>
                <div className="dashboard-plan-bar"><span style={{ width: `${plan.pct}%` }} /></div>
                <span className="dashboard-plan-foot">{plan.completed} of {plan.total} completed</span>
              </Link>
            );
          })}
        </div>
      </section>

      <section className="dashboard-lower-grid">
        <div className="dashboard-panel dashboard-cadence">
          <div className="dashboard-section-heading compact">
            <div>
              <span className="dashboard-kicker">YOUR MOMENTUM</span>
              <h2>Progress through the week</h2>
              <p>Tasks completed and created over the past 7 days</p>
            </div>
            <div className="dashboard-chart-legend"><span><i className="done" />Completed</span><span><i />Created</span></div>
          </div>
          <TaskCompletionChart data={weeklyChart} />
        </div>

        <div className="dashboard-panel dashboard-deadlines">
          <div className="dashboard-section-heading compact">
            <div>
              <span className="dashboard-kicker">COMING UP</span>
              <h2>Deadlines to keep in view</h2>
            </div>
            <Link to="/calendar" aria-label="Open calendar" className="dashboard-circle-link"><ArrowUpRight size={16} /></Link>
          </div>
          <div className="dashboard-deadline-list">
            {upcomingDeadlines.length === 0 ? (
              <div className="dashboard-empty"><Clock3 size={20} /><p>No deadlines on the horizon.</p><span>Add due dates to keep your plans in rhythm.</span></div>
            ) : upcomingDeadlines.map((task) => {
              const overdue = isTaskOverdue(task, todayIso);
              return (
                <Link key={task.id} to={`/plans/${task.planType || 'daily'}`} className="dashboard-deadline-row">
                  <span className={`dashboard-date-block${overdue ? ' overdue' : ''}`}>
                    <small>{new Date(`${task.dueDate}T00:00:00`).toLocaleDateString('en', { month: 'short' })}</small>
                    <strong>{new Date(`${task.dueDate}T00:00:00`).getDate()}</strong>
                  </span>
                  <span className="dashboard-deadline-copy"><strong>{task.title}</strong><small>{task.planType || 'daily'} plan · {formatShortDate(task.dueDate)}</small></span>
                  <span className={`dashboard-deadline-status${overdue ? ' overdue' : ''}`}>{getDaysRemainingLabel(task.dueDate, todayIso)}</span>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      <section className="dashboard-panel dashboard-recent">
        <div className="dashboard-section-heading compact">
          <div>
            <span className="dashboard-kicker">IN MOTION</span>
            <h2>Recently touched</h2>
          </div>
          <Link to="/tasks" className="dashboard-text-link">All tasks <ArrowRight size={15} /></Link>
        </div>
        {recentTasks.length === 0 ? (
          <div className="dashboard-recent-empty"><span><Check size={18} /></span><p>Your task list is clear.</p><button type="button" onClick={() => setCreateOpen(true)}>Add your first task <ArrowRight size={14} /></button></div>
        ) : (
          <div className="dashboard-task-list">
            {recentTasks.map((task) => (
              <div key={task.id} className="dashboard-task-row">
                <span className={`dashboard-task-check${task.status === 'completed' ? ' completed' : ''}`}>
                  {task.status === 'completed' && <Check size={13} />}
                </span>
                <div className="dashboard-task-name"><strong>{task.title}</strong><span>{task.planType || 'daily'} plan · {formatShortDate(task.dueDate)}</span></div>
                <PriorityBadge priority={task.priority} />
                <StatusBadge status={task.status} />
              </div>
            ))}
          </div>
        )}
      </section>

      <TaskFormModal isOpen={createOpen} onClose={() => setCreateOpen(false)} onSubmit={createTask} />
    </div>
  );
}
