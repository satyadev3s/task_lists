import api from './api';

export const calendarService = {
  async getMonthlyTasks({ month, status, priority } = {}) {
    const response = await api.get('/calendar', {
      params: {
        ...(month ? { month } : {}),
        ...(status && status !== 'all' ? { status } : {}),
        ...(priority && priority !== 'all' ? { priority } : {}),
      },
    });
    return response.data?.data ?? response.data;
  },
};
