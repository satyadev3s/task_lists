import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bell,
  HelpCircle,
  LogOut,
  Menu,
  Search,
  Settings,
  User,
  X,
} from 'lucide-react';
import { useAuth } from '../../hooks/useAuth';
import { useTasks } from '../../hooks/useTasks';
import Avatar from '../common/Avatar';
import Dropdown from '../common/Dropdown';
import Modal from '../common/Modal';
import { formatRelativeTime } from '../../utils/formatters';

export default function Navbar({ onOpenMobileMenu }) {
  const { user, logout } = useAuth();
  const {
    globalSearch,
    setGlobalSearch,
    notifications,
    unreadCount,
    markNotificationRead,
  } = useTasks();
  const navigate = useNavigate();
  const [helpOpen, setHelpOpen] = useState(false);

  const handleSearchKeyDown = (event) => {
    if (event.key === 'Enter' && globalSearch.trim()) {
      navigate('/tasks');
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const recentNotifications = notifications.slice(0, 4);

  return (
    <>
      <header className="sticky top-0 z-30 flex h-12 shrink-0 items-center justify-between gap-4 border-b border-slate-200/80 bg-white/95 px-4 backdrop-blur-sm sm:px-6">
        <div className="flex flex-1 items-center gap-3">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="Open navigation menu"
            className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 text-slate-600 hover:bg-slate-50 lg:hidden"
          >
            <Menu className="h-4 w-4" />
          </button>

          <div
            className="relative w-full max-w-sm"
            onKeyDown={handleSearchKeyDown}
          >
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={globalSearch}
              onChange={(e) => setGlobalSearch(e.target.value)}
              placeholder="Search tasks across all plans..."
              aria-label="Global search"
              className="h-8 w-full rounded-md border border-slate-200/90 bg-slate-50/70 pl-8 pr-8 text-[13px] text-slate-900 placeholder:text-slate-400 transition-colors focus:border-slate-400 focus:bg-white focus:outline-none"
            />
            {globalSearch ? (
              <button
                type="button"
                onClick={() => setGlobalSearch('')}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:text-slate-600"
              >
                <X className="h-3 w-3" />
              </button>
            ) : (
              <span className="pointer-events-none absolute right-2 top-1/2 hidden -translate-y-1/2 rounded border border-slate-200 bg-white px-1.5 py-0.5 text-[10px] font-medium text-slate-400 sm:inline-block">
                Enter
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1">
          <Dropdown
            align="right"
            trigger={
              <button
                type="button"
                aria-label="Notifications"
                className="relative inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900"
              >
                <Bell className="h-4 w-4" strokeWidth={1.75} />
                {unreadCount > 0 && (
                  <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-blue-600 ring-2 ring-white" />
                )}
              </button>
            }
            header={
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-900">
                  Notifications
                </span>
                <button
                  type="button"
                  onClick={() => navigate('/notifications')}
                  className="text-xs font-medium text-blue-600 hover:text-blue-700"
                >
                  View all
                </button>
              </div>
            }
            items={
              recentNotifications.length > 0
                ? recentNotifications.map((ntf) => ({
                    label: `${ntf.title} · ${formatRelativeTime(
                      ntf.createdAt
                    )}`,
                    onClick: () => {
                      markNotificationRead(ntf.id);
                      if (ntf.link) navigate(ntf.link);
                    },
                  }))
                : [
                    {
                      label: 'No notifications yet',
                      onClick: () => navigate('/notifications'),
                    },
                  ]
            }
          />

          <button
            type="button"
            onClick={() => setHelpOpen(true)}
            aria-label="Help and guide"
            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900"
          >
            <HelpCircle className="h-4 w-4" strokeWidth={1.75} />
          </button>

          <Dropdown
            align="right"
            trigger={
              <button
                type="button"
                aria-label="Open profile menu"
                className="ml-1 flex items-center gap-2 rounded-md p-0.5 transition-colors hover:bg-slate-100"
              >
                <Avatar
                  name={user?.name || 'User'}
                  color={user?.avatarColor || '#DBEAFE'}
                  ink={user?.avatarInk || '#1E40AF'}
                  size="sm"
                />
              </button>
            }
            header={
              <div>
                <p className="truncate text-sm font-medium text-slate-900">
                  {user?.name || 'User'}
                </p>
                <p className="truncate text-xs text-slate-500">
                  {user?.email || ''}
                </p>
              </div>
            }
            items={[
              {
                label: 'Profile & Account',
                icon: User,
                onClick: () => navigate('/settings'),
              },
              {
                label: 'Settings',
                icon: Settings,
                onClick: () => navigate('/settings'),
              },
              { divider: true },
              {
                label: 'Log out',
                icon: LogOut,
                danger: true,
                onClick: handleLogout,
              },
            ]}
          />
        </div>
      </header>

      <Modal
        isOpen={helpOpen}
        onClose={() => setHelpOpen(false)}
        title="TaskFlow Planner Guide"
        description="Organize your work across Daily, Weekly, Monthly, and Yearly horizons."
        size="sm"
      >
        <div className="space-y-3 text-sm text-slate-600">
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
            <h3 className="font-medium text-slate-900">Plan Horizons</h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              Use Daily, Weekly, Monthly, and Yearly plans to separate today&apos;s
              actions from long-term milestones.
            </p>
          </div>
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
            <h3 className="font-medium text-slate-900">Automatic Reminders</h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              TaskFlow notifies you automatically the day before a task is due
              and on the due date itself.
            </p>
          </div>
        </div>
      </Modal>
    </>
  );
}
