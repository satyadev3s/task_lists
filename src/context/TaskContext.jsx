import {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { taskService } from '../services/taskService';
import { notificationService } from '../services/notificationService';
import { useAuth } from '../hooks/useAuth';
import { INITIAL_NOTIFICATIONS, TODAY_ISO } from '../utils/mockData';
import { isTaskOverdue } from '../utils/formatters';
import { USE_MOCK_FALLBACK } from '../services/api';

export const TaskContext = createContext(null);

export function TaskProvider({ children }) {
  const { isAuthenticated } = useAuth();
  const [tasks, setTasks] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [globalSearch, setGlobalSearch] = useState('');
  const [toasts, setToasts] = useState([]);
  const shownReminderIds = useRef(new Set());

  const addToast = useCallback((message, type = 'success') => {
    const id = `toast_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 3600);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const surfaceReminderToasts = useCallback(
    (list = []) => {
      list.forEach((item) => {
        if (
          !item.read &&
          !shownReminderIds.current.has(item.id) &&
          (item.title === 'Task due tomorrow' ||
            item.title === 'Task due today' ||
            item.title === 'Overdue task reminder')
        ) {
          shownReminderIds.current.add(item.id);
          addToast(
            `${item.title}: ${item.message}`,
            item.type === 'warning' ? 'error' : 'info'
          );
        }
      });
    },
    [addToast]
  );

  const refreshNotifications = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      const res = await notificationService.getNotifications();
      if (res?.notifications) {
        setNotifications(res.notifications);
        surfaceReminderToasts(res.notifications);
      }
    } catch {
      // Ignore transient background refresh errors
    }
  }, [isAuthenticated, surfaceReminderToasts]);

  const fetchAllData = useCallback(async () => {
    if (!isAuthenticated) return;
    setLoading(true);
    setError(null);
    try {
      const [tasksRes, notifRes] = await Promise.all([
        taskService.getTasks({ limit: 100 }),
        notificationService.getNotifications().catch(() => ({
          notifications: USE_MOCK_FALLBACK ? INITIAL_NOTIFICATIONS : [],
        })),
      ]);
      setTasks(tasksRes.tasks || []);
      const notifList = notifRes.notifications || [];
      setNotifications(notifList);
      surfaceReminderToasts(notifList);
    } catch (err) {
      setError(err.message || 'Failed to load your tasks.');
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, surfaceReminderToasts]);

  useEffect(() => {
    if (isAuthenticated) {
      fetchAllData();
    } else {
      setTasks([]);
      setNotifications([]);
      setLoading(false);
    }
  }, [isAuthenticated, fetchAllData]);

  useEffect(() => {
    if (!isAuthenticated) return undefined;
    const intervalId = setInterval(refreshNotifications, 15000);
    window.addEventListener('focus', refreshNotifications);
    return () => {
      clearInterval(intervalId);
      window.removeEventListener('focus', refreshNotifications);
    };
  }, [isAuthenticated, refreshNotifications]);

  const createTask = useCallback(
    async (payload) => {
      try {
        const res = await taskService.createTask(payload);
        const created = res.task || res;
        setTasks((prev) => [created, ...prev]);
        addToast('Task added to your plan.', 'success');
        refreshNotifications();
        return created;
      } catch (err) {
        addToast(err.message || 'Could not create task.', 'error');
        throw err;
      }
    },
    [addToast, refreshNotifications]
  );

  const updateTask = useCallback(
    async (id, payload, { silent = false } = {}) => {
      const previous = tasks;
      setTasks((prev) =>
        prev.map((task) =>
          task.id === id
            ? { ...task, ...payload, updatedAt: new Date().toISOString() }
            : task
        )
      );
      try {
        const res = await taskService.updateTask(id, payload);
        const updated = res.task || res;
        setTasks((prev) =>
          prev.map((task) => (task.id === id ? updated : task))
        );
        if (!silent) {
          addToast('Task updated.', 'success');
        }
        refreshNotifications();
        return updated;
      } catch (err) {
        setTasks(previous);
        addToast(err.message || 'Could not update task.', 'error');
        throw err;
      }
    },
    [tasks, addToast, refreshNotifications]
  );

  const deleteTask = useCallback(
    async (id) => {
      const previous = tasks;
      setTasks((prev) => prev.filter((task) => task.id !== id));
      try {
        await taskService.deleteTask(id);
        addToast('Task deleted.', 'success');
      } catch (err) {
        setTasks(previous);
        addToast(err.message || 'Could not delete task.', 'error');
        throw err;
      }
    },
    [tasks, addToast]
  );

  const markNotificationRead = useCallback(async (id) => {
    setNotifications((prev) =>
      prev.map((item) => (item.id === id ? { ...item, read: true } : item))
    );
    try {
      await notificationService.markAsRead(id);
    } catch {
      // ignore if offline
    }
  }, []);

  const markAllNotificationsRead = useCallback(async () => {
    setNotifications((prev) => prev.map((item) => ({ ...item, read: true })));
    try {
      await notificationService.markAllAsRead();
    } catch {
      // ignore if offline
    }
    addToast('All notifications marked as read.', 'success');
  }, [addToast]);

  const deleteNotification = useCallback(
    async (id) => {
      setNotifications((prev) => prev.filter((item) => item.id !== id));
      try {
        await notificationService.deleteNotification(id);
      } catch {
        // ignore if offline
      }
      addToast('Notification deleted.', 'success');
    },
    [addToast]
  );

  const clearNotifications = useCallback(async () => {
    setNotifications([]);
    try {
      await notificationService.clearAll();
    } catch {
      // ignore if offline
    }
    addToast('Notifications cleared.', 'success');
  }, [addToast]);

  const stats = useMemo(() => {
    const todayIso = new Date().toISOString().slice(0, 10) || TODAY_ISO;
    const total = tasks.length;
    const completed = tasks.filter((t) => t.status === 'completed').length;
    const pending = tasks.filter((t) => t.status !== 'completed').length;
    const overdue = tasks.filter((t) => isTaskOverdue(t, todayIso)).length;
    const completionRate = total > 0 ? Math.round((completed / total) * 100) : 0;
    return { total, completed, pending, overdue, completionRate };
  }, [tasks]);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  return (
    <TaskContext.Provider
      value={{
        tasks,
        notifications,
        unreadCount,
        stats,
        loading,
        error,
        globalSearch,
        setGlobalSearch,
        toasts,
        addToast,
        dismissToast,
        fetchAllData,
        createTask,
        updateTask,
        deleteTask,
        markNotificationRead,
        markAllNotificationsRead,
        deleteNotification,
        clearNotifications,
      }}
    >
      {children}
    </TaskContext.Provider>
  );
}
