import api from './api';

export const dashboardService = {
  async getStats() {
    const response = await api.get('/dashboard/stats');
    return response.data?.data ?? response.data;
  },

  async getRecentTasks() {
    const response = await api.get('/dashboard/recent-tasks');
    return response.data?.data ?? response.data;
  },

  async getUpcomingDeadlines() {
    const response = await api.get('/dashboard/upcoming-deadlines');
    return response.data?.data ?? response.data;
  },
};
