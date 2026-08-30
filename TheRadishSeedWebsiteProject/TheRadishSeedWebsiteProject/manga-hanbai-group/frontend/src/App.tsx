import { lazy, Suspense } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './contexts/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import ErrorBoundary from './components/ErrorBoundary';
import ToastHost from './components/ToastHost';
// 管理后台是管理员登录后的目标页，静态导入保证秒开（其余页面懒加载）
import AdminDashboard from './pages/AdminDashboard';
// Dashboard 是普通用户登录后的落地页，静态导入避免懒加载卡住（之前 .jsx 类型注解曾致模块转换失败）
import Dashboard from './pages/Dashboard.jsx';
// ProjectDetail 是稿件提交/审核的主要页面，静态导入保证稳定
import ProjectDetail from './pages/ProjectDetail.jsx';

// 路由级代码分割：页面按需加载，减小首包体积
const Home = lazy(() => import('./pages/Home'));
const MangaDetailPage = lazy(() => import('./pages/MangaDetailPage'));
const NotFound = lazy(() => import('./pages/NotFound'));
const ForgotPassword = lazy(() => import('./pages/ForgotPassword'));
const ResetPassword = lazy(() => import('./pages/ResetPassword'));
const Profile = lazy(() => import('./pages/Profile'));
const Notifications = lazy(() => import('./pages/Notifications'));

const RouteLoading = () => (
  <div className="route-loading">
    <div className="loading-spinner"></div>
    <p className="loading-text">加载中...</p>
  </div>
);

function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <ToastHost />
        <Router>
          <Suspense fallback={<RouteLoading />}>
            <Routes>
            <Route path="/" element={<Home />} />
            {/* 独立登录页已移除，统一走首页登录弹窗 */}
            <Route path="/login" element={<Navigate to="/" replace />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/reset-password" element={<ResetPassword />} />
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute>
                  <Dashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/project/:id"
              element={
                <ProtectedRoute>
                  <ProjectDetail />
                </ProtectedRoute>
              }
            />
            <Route path="/manga/:id" element={<MangaDetailPage />} />
            <Route
              path="/profile"
              element={
                <ProtectedRoute>
                  <Profile />
                </ProtectedRoute>
              }
            />
            <Route
              path="/notifications"
              element={
                <ProtectedRoute>
                  <Notifications />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin"
              element={
                <ProtectedRoute requireAdmin>
                  <AdminDashboard />
                </ProtectedRoute>
              }
            />
            <Route path="*" element={<NotFound />} />
            </Routes>
          </Suspense>
        </Router>
      </AuthProvider>
    </ErrorBoundary>
  );
}

export default App;
