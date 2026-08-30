import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

interface ProtectedRouteProps {
  children: React.ReactNode;
  requireAdmin?: boolean;
}

const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ children, requireAdmin = false }) => {
  const { isAuthenticated, isAdmin, isLoading } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="route-loading">
        <div className="loading-spinner"></div>
        <p className="loading-text">加载中...</p>
      </div>
    );
  }

  if (!isAuthenticated) {
    // 未登录：回首页并弹出登录弹窗（稍等导航栏挂载后再触发事件）
    setTimeout(() => window.dispatchEvent(new Event('openLoginModal')), 120);
    return <Navigate to="/" state={{ from: location }} replace />;
  }

  if (requireAdmin && !isAdmin) {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
};

export default ProtectedRoute;
