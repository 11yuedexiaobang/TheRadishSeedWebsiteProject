type ToastType = 'success' | 'error' | 'info';

export interface ToastItem {
  id: number;
  type: ToastType;
  message: string;
}

type ToastListener = (toasts: ToastItem[]) => void;

let toasts: ToastItem[] = [];
let listeners: ToastListener[] = [];
let nextId = 1;

const emit = () => {
  listeners.forEach((listener) => listener([...toasts]));
};

const remove = (id: number) => {
  toasts = toasts.filter((toast) => toast.id !== id);
  emit();
};

const push = (type: ToastType, message: string, duration = 4000) => {
  const id = nextId++;
  toasts = [...toasts, { id, type, message }];
  emit();

  if (duration > 0) {
    setTimeout(() => remove(id), duration);
  }
};

export const toast = {
  success: (message: string, duration?: number) => push('success', message, duration),
  error: (message: string, duration?: number) => push('error', message, duration),
  info: (message: string, duration?: number) => push('info', message, duration),
  remove,
};

export const subscribe = (listener: ToastListener): (() => void) => {
  listeners.push(listener);
  return () => {
    listeners = listeners.filter((l) => l !== listener);
  };
};
