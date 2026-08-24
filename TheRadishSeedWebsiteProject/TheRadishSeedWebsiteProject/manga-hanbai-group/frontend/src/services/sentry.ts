/**
 * 前端错误监控（可选接入，默认不启用、不影响构建）
 *
 * 启用方式：
 *  1. 在 Sentry（sentry.io）注册免费账号（免费额度 5000 events/月），创建前端项目拿到 DSN
 *  2. 安装依赖：npm i @sentry/react
 *  3. 在 frontend/.env.production 配置：VITE_SENTRY_DSN=https://xxxxx@sentry.io/yyyy
 *
 * 未配置 VITE_SENTRY_DSN 或未安装 SDK 时，所有函数静默跳过。
 * 使用变量 + @vite-ignore 动态导入，避免依赖未安装时 TS/Vite 构建失败。
 */

// 仅声明用到的 API 形状，避免对未安装的 @sentry/react 产生静态类型依赖
interface SentryLike {
  init(options: { dsn: string; environment: string; tracesSampleRate: number }): void;
  captureException(error: unknown, context?: { extra?: Record<string, unknown> }): void;
}

const SENTRY_MODULE = '@sentry/react';

let enabled = false;
let Sentry: SentryLike | null = null;

export async function initSentry(): Promise<void> {
  const dsn = import.meta.env.VITE_SENTRY_DSN as string | undefined;
  if (!dsn || enabled) return;

  try {
    // @vite-ignore：留给浏览器运行时加载，SDK 未安装时抛出并被捕获
    Sentry = (await import(/* @vite-ignore */ SENTRY_MODULE)) as unknown as SentryLike;
    Sentry.init({
      dsn,
      environment: import.meta.env.MODE,
      tracesSampleRate: 0.1,
    });
    enabled = true;
    console.info('[sentry] 前端错误监控已启用');
  } catch {
    console.warn('[sentry] @sentry/react 未安装，错误上报已跳过（npm i @sentry/react 后启用）');
  }
}

export function reportError(error: unknown, extra?: Record<string, unknown>): void {
  if (!enabled || !Sentry) return;
  try {
    Sentry.captureException(error, extra ? { extra } : undefined);
  } catch {
    // 上报失败不影响业务
  }
}
