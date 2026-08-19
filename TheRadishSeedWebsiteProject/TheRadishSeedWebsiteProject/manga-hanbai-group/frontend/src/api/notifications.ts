import api from './index';

export interface Notification {
  id: string;
  type: string;
  title: string;
  content?: string;
  isRead: boolean;
  createdAt: string;
}

export interface NotificationList {
  data: Notification[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  unreadCount: number;
}

export const getNotifications = async (page: number = 1, limit: number = 10): Promise<NotificationList> => {
  const response = await api.get('/notifications', { params: { page, limit } });
  return response.data;
};

export const getUnreadCount = async (): Promise<{ count: number }> => {
  const response = await api.get('/notifications/unread-count');
  return response.data;
};

export const markNotificationRead = async (id: string): Promise<void> => {
  await api.put(`/notifications/${id}/read`);
};

export const markAllNotificationsRead = async (): Promise<{ count: number }> => {
  const response = await api.put('/notifications/read-all');
  return response.data;
};
