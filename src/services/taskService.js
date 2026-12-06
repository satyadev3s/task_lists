import api, { USE_MOCK_FALLBACK } from './api';
import { INITIAL_TASKS } from '../utils/mockData';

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
      return { tasks: INITIAL_TASKS.map(normalizeTask) };
    }
  },

  async getTaskById(id) {
    const response = await api.get(`/tasks/${id}`);
    const data = unwrap(response);
    return { task: normalizeTask(data.task || data) };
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
    const response = await api.post('/tasks', body);
    const data = unwrap(response);
    return { task: normalizeTask(data.task || data) };
  },

  async updateTask(id, payload) {
    const response = await api.patch(`/tasks/${id}`, payload);
    const data = unwrap(response);
    return { task: normalizeTask(data.task || data) };
  },

  async deleteTask(id) {
    const response = await api.delete(`/tasks/${id}`);
    return unwrap(response);
  },
};
