import React, { useCallback, useEffect, useState } from 'react';
import {
  getNotifications,
  markNotificationRead,
  markAllNotificationsRead,
  Notification,
} from '../api/notifications';
import Pagination from '../components/Pagination';

const PAGE_SIZE = 10;

const Notifications: React.FC = () => {
  const [items, setItems] = useState<Notification[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [unreadCount, setUnreadCount] = useState(0);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async (p: number) => {
    setLoading(true);
    try {
      const result = await getNotifications(p, PAGE_SIZE);
      setItems(result.data);
      setTotal(result.total);
      setTotalPages(result.totalPages || 1);
      setUnreadCount(result.unreadCount || 0);
    } catch {
      setItems([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load(page);
  }, [page, load]);

  const handleRead = async (id: string) => {
    try {
      await markNotificationRead(id);
      setItems((prev) => prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)));
      setUnreadCount((c) => Math.max(0, c - 1));
    } catch {
      // 忽略
    }
  };

  const handleReadAll = async () => {
    try {
      await markAllNotificationsRead();
      setItems((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch {
      // 忽略
    }
  };

  return (
    <div className="notifications-page">
      <div className="notifications-page-header">
        <h2 className="notifications-page-title">
          通知中心{unreadCount > 0 && <span className="notification-badge">{unreadCount}</span>}
        </h2>
        <button className="btn btn-secondary" onClick={handleReadAll} disabled={unreadCount === 0}>
          全部已读
        </button>
      </div>

      <div className="notification-page-list">
        {loading && items.length === 0 && <div className="notification-empty">加载中...</div>}
        {!loading && items.length === 0 && <div className="notification-empty">暂无通知</div>}
        {items.map((n) => (
          <div
            key={n.id}
            className={`notification-item ${n.isRead ? '' : 'unread'}`}
            onClick={() => handleRead(n.id)}
          >
            <div className="notification-item-title">{n.title}</div>
            {n.content && <div className="notification-item-content">{n.content}</div>}
            <div className="notification-item-time">{new Date(n.createdAt).toLocaleString()}</div>
          </div>
        ))}
      </div>

      {totalPages > 1 && (
        <Pagination
          currentPage={page}
          totalPages={totalPages}
          totalItems={total}
          itemsPerPage={PAGE_SIZE}
          onPageChange={setPage}
        />
      )}
    </div>
  );
};

export default Notifications;
