import { Component, ErrorInfo, ReactNode } from 'react';
import { reportError } from '../services/sentry';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('页面渲染出错:', error, errorInfo);
    // 若已启用 Sentry（VITE_SENTRY_DSN），自动上报错误
    reportError(error, { componentStack: errorInfo.componentStack });
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="error-boundary">
          <div className="error-boundary-icon">⚠️</div>
          <h2 className="error-boundary-title">页面出错了</h2>
          <p className="error-boundary-message">
            {this.state.error?.message || '发生了未知错误，请刷新页面重试。'}
          </p>
          <div className="error-boundary-actions">
            <button className="btn btn-primary" onClick={this.handleReset}>
              重试
            </button>
            <button className="btn btn-secondary" onClick={() => window.location.reload()}>
              刷新页面
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
