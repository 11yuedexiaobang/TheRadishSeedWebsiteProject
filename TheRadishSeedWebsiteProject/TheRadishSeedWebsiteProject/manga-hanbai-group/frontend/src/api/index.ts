import axios from 'axios';
import { toast } from '../services/toast';

const api = axios.create({
  baseURL: '/api',
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true,
  timeout: 15000,
});

let csrfToken: string = '';
let isRefreshing = false;
let failedQueue: Array<{ resolve: (token: string) => void; reject: (error: any) => void }> = [];

export const fetchCsrfToken = async (): Promise<string> => {
  if (csrfToken) return csrfToken;
  try {
    const response = await api.get('/auth/csrf-token');
    csrfToken = response.data.csrfToken;
    return csrfToken;
  } catch {
    return '';
  }
};

const processQueue = (error: any, token: string | null = null) => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token!);
    }
  });
  failedQueue = [];
};

api.interceptors.request.use(
  async (config) => {
    // 写请求（POST/PUT/PATCH/DELETE）前若尚未拿到 CSRF token（如页面加载时后端未就绪），自动补拉一次
    const method = (config.method || 'get').toLowerCase();
    if (method !== 'get' && method !== 'head' && method !== 'options' && !csrfToken) {
      await fetchCsrfToken();
    }
    if (csrfToken) {
      config.headers['X-CSRF-Token'] = csrfToken;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    if (!originalRequest) return Promise.reject(error);

    // 通用失败重试：仅 GET 请求（避免写操作重复提交），5xx 或网络错误，最多 2 次，指数退避
    const retryableMethod = (originalRequest.method || 'get').toLowerCase() === 'get';
    const statusCode = error.response?.status;
    const isNetworkError = !error.response;
    if (
      retryableMethod &&
      (originalRequest._retryCount || 0) < 2 &&
      (isNetworkError || (statusCode >= 500 && statusCode <= 599))
    ) {
      originalRequest._retryCount = (originalRequest._retryCount || 0) + 1;
      await new Promise((r) => setTimeout(r, 600 * originalRequest._retryCount));
      return api(originalRequest);
    }

    if (!error.response) {
      if (error.code === 'ECONNABORTED') {
        toast.error('请求超时，请检查网络后重试');
      } else {
        toast.error('网络连接失败，请检查网络后重试');
      }
      return Promise.reject(error);
    }

    if (error.response && error.response.status === 500) {
      toast.error('服务器开小差了，请稍后重试');
    }

    // 登录/注册/验证类请求的 401/403 是正常业务响应，不走 refresh / CSRF 重试
    const isAuthEndpoint = ['/auth/login', '/auth/register', '/auth/verify-email', '/auth/resend-verification'].some(
      (path) => originalRequest.url.includes(path),
    );
    if (isAuthEndpoint) {
      return Promise.reject(error);
    }

    if (error.response && error.response.status === 401 && !originalRequest._retry) {
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        })
          .then((token) => {
            originalRequest.headers['Authorization'] = `Bearer ${token}`;
            return api(originalRequest);
          })
          .catch((err) => {
            return Promise.reject(err);
          });
      }

      originalRequest._retry = true;
      isRefreshing = true;

      return new Promise((resolve, reject) => {
        api
          .post('/auth/refresh')
          .then(() => {
            isRefreshing = false;
            processQueue(null);
            resolve(api(originalRequest));
          })
          .catch((err) => {
            isRefreshing = false;
            processQueue(err);
            if (!originalRequest.url.includes('/auth/profile')) {
              window.location.href = '/';
            }
            reject(err);
          });
      });
    }

    if (error.response && error.response.status === 403 && !originalRequest._csrfRetry) {
      originalRequest._csrfRetry = true;
      csrfToken = '';
      try {
        const token = await fetchCsrfToken();
        originalRequest.headers['X-CSRF-Token'] = token;
        return api(originalRequest);
      } catch (e) {
        return Promise.reject(e);
      }
    }

    return Promise.reject(error);
  }
);

fetchCsrfToken();

export default api;
