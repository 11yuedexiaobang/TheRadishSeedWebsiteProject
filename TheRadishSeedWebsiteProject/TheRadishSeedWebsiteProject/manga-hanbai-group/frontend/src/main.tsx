import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';
import './styles/extra.css';
import { initSentry } from './services/sentry';

// 可选错误监控初始化（未配置 VITE_SENTRY_DSN 时立即返回，不影响启动）
initSentry().then(() => {
  ReactDOM.createRoot(document.getElementById('root')!).render(
    <React.StrictMode>
      <App />
    </React.StrictMode>,
  );
});
