import api from './api';

export const notificationService = {
  async getNotifications(unreadOnly = false) {
    const response = await api.get('/notifications', {
      params: unreadOnly ? { unreadOnly: true } : {},
    });
    return response.data?.data ?? response.data;
  },

  async markAsRead(id) {
    const response = await api.patch(`/notifications/${id}/read`);
    return response.data?.data ?? response.data;
  },

  async markAllAsRead() {
    const response = await api.patch('/notifications/read-all');
    return response.data?.data ?? response.data;
  },

  async deleteNotification(id) {
    const response = await api.delete(`/notifications/${id}`);
    return response.data?.data ?? response.data;
  },

  async clearAll() {
    const response = await api.delete('/notifications');
    return response.data?.data ?? response.data;
  },
};
