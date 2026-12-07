import api, { USE_MOCK_FALLBACK } from './api';

const MOCK_TASKS_PREFIX = 'taskflow_mock_tasks_';
const MOCK_USER_KEY = 'taskflow_mock_user';

function getMockTasksKey() {
  try {
    const raw = localStorage.getItem(MOCK_USER_KEY);
    const user = raw ? JSON.parse(raw) : null;
    const scope = (user?.email || 'default').toLowerCase();
    return `${MOCK_TASKS_PREFIX}${scope}`;
  } catch {
    return `${MOCK_TASKS_PREFIX}default`;
  }
}

function loadMockTasks() {
  try {
    const raw = localStorage.getItem(getMockTasksKey());
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveMockTasks(tasks) {
  try {
    localStorage.setItem(getMockTasksKey(), JSON.stringify(tasks));
  } catch {
    // Ignore storage quota errors
  }
  return tasks;
}

function normalizeTask(task) {
  if (!task) return task;
  const dueDate = task.dueDate ? String(task.dueDate).slice(0, 10) : '';
  const status = task.status === 'in-progress' ? 'in_progress' : task.status;

  return {
    ...task,
    id: task.id || task._id,
    planType: task.planType || 'daily',
    dueDate,
    status,
  };
}

function unwrap(response) {
  return response.data?.data ?? response.data;
}

export const taskService = {
  async getTasks(params = {}) {
    try {
      const response = await api.get('/tasks', { params });
      const data = unwrap(response);
      const rawTasks = data.tasks || data || [];
      return {
        tasks: rawTasks.map(normalizeTask),
        pagination: data.pagination,
      };
    } catch (error) {
      if (!USE_MOCK_FALLBACK) throw error;
      return { tasks: loadMockTasks().map(normalizeTask) };
    }
  },

  async getTaskById(id) {
    try {
      const response = await api.get(`/tasks/${id}`);
      const data = unwrap(response);
      return { task: normalizeTask(data.task || data) };
    } catch (error) {
      if (!USE_MOCK_FALLBACK) throw error;
      const found = loadMockTasks().find((t) => (t.id || t._id) === id);
      return { task: normalizeTask(found || null) };
    }
  },

  async createTask(payload) {
    const body = {
      title: payload.title,
      description: payload.description || '',
      status: payload.status || 'todo',
      priority: payload.priority || 'medium',
      planType: payload.planType || 'daily',
      dueDate: payload.dueDate || undefined,
    };
    try {
      const response = await api.post('/tasks', body);
      const data = unwrap(response);
      return { task: normalizeTask(data.task || data) };
    } catch (error) {
      if (!USE_MOCK_FALLBACK) throw error;
      const created = normalizeTask({
        ...body,
        id: `tsk_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
      saveMockTasks([created, ...loadMockTasks()]);
      return { task: created };
    }
  },

  async updateTask(id, payload) {
    try {
      const response = await api.patch(`/tasks/${id}`, payload);
      const data = unwrap(response);
      return { task: normalizeTask(data.task || data) };
    } catch (error) {
      if (!USE_MOCK_FALLBACK) throw error;
      let updatedTask = null;
      const next = loadMockTasks().map((t) => {
        if ((t.id || t._id) !== id) return t;
        updatedTask = normalizeTask({
          ...t,
          ...payload,
          updatedAt: new Date().toISOString(),
        });
        return updatedTask;
      });
      saveMockTasks(next);
      return { task: updatedTask };
    }
  },

  async deleteTask(id) {
    try {
      const response = await api.delete(`/tasks/${id}`);
      return unwrap(response);
    } catch (error) {
      if (!USE_MOCK_FALLBACK) throw error;
      saveMockTasks(loadMockTasks().filter((t) => (t.id || t._id) !== id));
      return { success: true };
    }
  },
};
