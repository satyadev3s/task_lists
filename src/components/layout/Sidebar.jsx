import { NavLink } from 'react-router-dom';
import {
  Bell,
  Calendar,
  CalendarDays,
  CalendarRange,
  CheckSquare,
  LayoutDashboard,
  Settings,
  Sun,
  Target,
  X,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useTasks } from '../../hooks/useTasks';
import Avatar from '../common/Avatar';

function TaskFlowLogo() {
  return (
    <div className="flex items-center gap-2.5">
      <div className="taskflow-mark flex h-8 w-8 items-center justify-center rounded-[10px] bg-[#244B43] text-white">
        <svg
          width="15"
          height="15"
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <path
            d="M4 7H20M4 12H14M4 17H10"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
            <circle cx="18.5" cy="16.5" r="2.5" fill="#C2D991" />
        </svg>
      </div>
      <div className="flex flex-col">
        <span className="text-[14px] font-semibold tracking-[-0.01em] text-slate-900 leading-none">
          TaskFlow
        </span>
        <span className="mt-0.5 text-[11px] font-medium text-slate-500 leading-none">
          Planner
        </span>
      </div>
    </div>
  );
}

export default function Sidebar({ mobileOpen, onClose }) {
  const { user } = useAuth();
  const { tasks, unreadCount, stats } = useTasks();

  const countByPlan = (planType) =>
    tasks.filter(
      (t) => (t.planType || 'daily') === planType && t.status !== 'completed'
    ).length;

  const workspaceItems = [
    { to: '/dashboard', label: 'Overview', icon: LayoutDashboard },
    {
      to: '/tasks',
      label: 'All Tasks',
      icon: CheckSquare,
      badge: stats.pending > 0 ? stats.pending : null,
    },
    { to: '/calendar', label: 'Calendar', icon: Calendar },
  ];

  const planItems = [
    {
      to: '/plans/daily',
      label: 'Daily Plan',
      icon: Sun,
      badge: countByPlan('daily') || null,
    },
    {
      to: '/plans/weekly',
      label: 'Weekly Plan',
      icon: CalendarDays,
      badge: countByPlan('weekly') || null,
    },
    {
      to: '/plans/monthly',
      label: 'Monthly Plan',
      icon: CalendarRange,
      badge: countByPlan('monthly') || null,
    },
    {
      to: '/plans/yearly',
      label: 'Yearly Plan',
      icon: Target,
      badge: countByPlan('yearly') || null,
    },
  ];

  const utilityItems = [
    {
      to: '/notifications',
      label: 'Notifications',
      icon: Bell,
      badge: unreadCount > 0 ? unreadCount : null,
      alert: true,
    },
    { to: '/settings', label: 'Settings', icon: Settings },
  ];

  const renderItem = (item) => {
    const Icon = item.icon;
    return (
      <NavLink
        key={item.to}
        to={item.to}
        onClick={onClose}
        className={({ isActive }) =>
          `group flex items-center justify-between rounded-md px-2.5 py-1.5 text-[13px] transition-colors ${
            isActive
              ? 'bg-[#ECEEF2] font-medium text-slate-950'
              : 'font-normal text-slate-600 hover:bg-slate-100/80 hover:text-slate-900'
          }`
        }
      >
        {({ isActive }) => (
          <>
            <span className="flex items-center gap-2.5">
              <Icon
                strokeWidth={1.75}
                className={`h-4 w-4 shrink-0 transition-colors ${
                  isActive
                    ? 'text-slate-900'
                    : 'text-slate-400 group-hover:text-slate-600'
                }`}
              />
              <span>{item.label}</span>
            </span>
            {item.badge !== null && item.badge !== undefined && (
              <span
                className={`inline-flex min-w-[18px] items-center justify-center rounded px-1.5 py-0.5 text-[11px] font-medium tabular-nums ${
                  item.alert
                    ? 'bg-blue-600 text-white'
                    : isActive
                    ? 'bg-white text-slate-700'
                    : 'text-slate-500'
                }`}
              >
                {item.badge}
              </span>
            )}
          </>
        )}
      </NavLink>
    );
  };

  const renderNavLinks = () => (
    <nav
      className="flex-1 space-y-5 overflow-y-auto px-3 py-4"
      aria-label="Main navigation"
    >
      <div>
        <p className="mb-1.5 px-2.5 text-[11px] font-medium text-slate-400">
          Workspace
        </p>
        <div className="space-y-0.5">{workspaceItems.map(renderItem)}</div>
      </div>

      <div>
        <p className="mb-1.5 px-2.5 text-[11px] font-medium text-slate-400">
          Plans
        </p>
        <div className="space-y-0.5">{planItems.map(renderItem)}</div>
      </div>

      <div>
        <p className="mb-1.5 px-2.5 text-[11px] font-medium text-slate-400">
          Account
        </p>
        <div className="space-y-0.5">{utilityItems.map(renderItem)}</div>
      </div>
    </nav>
  );

  const userFooter = (
    <div className="border-t border-slate-200/80 p-2.5">
      <NavLink
        to="/settings"
        onClick={onClose}
        className="flex items-center gap-2.5 rounded-md p-1.5 transition-colors hover:bg-slate-100/80"
      >
        <Avatar
          name={user?.name || 'User'}
          color={user?.avatarColor || '#DBEAFE'}
          ink={user?.avatarInk || '#1E40AF'}
          size="sm"
        />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[13px] font-medium text-slate-900">
            {user?.name || 'User'}
          </p>
          <p className="truncate text-[11px] text-slate-500">
            {user?.email || 'Personal workspace'}
          </p>
        </div>
      </NavLink>
    </div>
  );

  return (
    <>
      <aside className="hidden w-56 shrink-0 flex-col border-r border-slate-200/80 bg-[#FAFAFB] lg:flex">
        <div className="flex h-12 items-center border-b border-slate-200/80 px-4">
          <TaskFlowLogo />
        </div>
        {renderNavLinks()}
        {userFooter}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-950/35 backdrop-blur-[1px]"
            onClick={onClose}
            aria-hidden="true"
          />
          <aside className="relative z-10 flex w-64 max-w-[80vw] flex-col bg-[#FAFAFB] shadow-xl">
            <div className="flex h-12 items-center justify-between border-b border-slate-200/80 px-4">
              <TaskFlowLogo />
              <button
                type="button"
                onClick={onClose}
                aria-label="Close navigation menu"
                className="rounded-md p-1 text-slate-400 hover:bg-slate-200/60 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {renderNavLinks()}
            {userFooter}
          </aside>
        </div>
      )}
    </>
  );
}
