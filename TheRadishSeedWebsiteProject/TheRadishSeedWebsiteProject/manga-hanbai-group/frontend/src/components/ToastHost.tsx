import React, { useEffect, useState } from 'react';
import { toast, subscribe, ToastItem } from '../services/toast';
import './toast.css';

const ToastHost: React.FC = () => {
  const [items, setItems] = useState<ToastItem[]>([]);

  useEffect(() => {
    return subscribe(setItems);
  }, []);

  if (items.length === 0) {
    return null;
  }

  return (
    <div className="toast-host" role="status" aria-live="polite">
      {items.map((item) => (
        <div
          key={item.id}
          className={`toast-item toast-${item.type}`}
          onClick={() => toast.remove(item.id)}
        >
          <span className="toast-icon">
            {item.type === 'success' ? '✓' : item.type === 'error' ? '✕' : 'ℹ'}
          </span>
          <span className="toast-message">{item.message}</span>
        </div>
      ))}
    </div>
  );
};

export default ToastHost;
