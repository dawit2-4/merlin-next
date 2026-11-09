import { apiRequest } from "@/lib/api";

export interface AppNotification {
  id: string;
  user_id: string;
  institution_id?: string;
  title: string;
  message: string;
  type: string;
  reference_id?: string;
  is_read: boolean;
  created_at: string;
}

export interface NotificationListResponse {
  notifications: AppNotification[];
  total: number;
  unread: number;
}

export const notificationService = {
  async getNotifications(limit = 20, page = 1): Promise<NotificationListResponse> {
    const res = await apiRequest<NotificationListResponse>(
      `/notifications?limit=${limit}&page=${page}`
    );
    return res.data || { notifications: [], total: 0, unread: 0 };
  },

  async markAsRead(id: string): Promise<void> {
    await apiRequest(`/notifications/${id}/read`, {
      method: "PATCH",
    });
  },

  async markAllAsRead(): Promise<void> {
    await apiRequest("/notifications/mark-all-read", {
      method: "PATCH",
    });
  },
};
