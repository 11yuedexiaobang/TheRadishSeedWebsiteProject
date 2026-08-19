import { toast, subscribe } from './toast';

describe('toast store', () => {
  it('推送消息并通知监听者', () => {
    const listener = vi.fn();
    const unsubscribe = subscribe(listener);

    toast.info('hello');

    expect(listener).toHaveBeenCalled();
    const items = listener.mock.calls[listener.mock.calls.length - 1][0];
    expect(items.some((t: any) => t.message === 'hello' && t.type === 'info')).toBe(true);

    unsubscribe();
  });

  it('按 id 移除消息', () => {
    const listener = vi.fn();
    const unsubscribe = subscribe(listener);

    toast.error('remove-me', 0);
    const items = listener.mock.calls[listener.mock.calls.length - 1][0];
    const target = items.find((t: any) => t.message === 'remove-me');
    expect(target).toBeTruthy();

    toast.remove(target.id);
    const itemsAfter = listener.mock.calls[listener.mock.calls.length - 1][0];
    expect(itemsAfter.some((t: any) => t.id === target.id)).toBe(false);

    unsubscribe();
  });

  it('支持成功/错误/信息三种类型', () => {
    const listener = vi.fn();
    const unsubscribe = subscribe(listener);

    toast.success('ok');
    toast.error('bad');
    toast.info('note');

    const items = listener.mock.calls[listener.mock.calls.length - 1][0];
    expect(items.some((t: any) => t.type === 'success')).toBe(true);
    expect(items.some((t: any) => t.type === 'error')).toBe(true);
    expect(items.some((t: any) => t.type === 'info')).toBe(true);

    unsubscribe();
  });
});
