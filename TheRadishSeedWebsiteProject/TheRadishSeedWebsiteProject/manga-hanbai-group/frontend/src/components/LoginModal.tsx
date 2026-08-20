import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Modal from './Modal';
import { useAuth } from '../contexts/AuthContext';

interface LoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSwitchToRegister?: () => void;
  onForgotPassword?: () => void;
}

const LoginModal: React.FC<LoginModalProps> = ({ 
  isOpen, 
  onClose,
  onSwitchToRegister,
  onForgotPassword
}) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      const result = await login(username, password);

      if (result.success) {
        setUsername('');
        setPassword('');
        onClose();

        setTimeout(() => {
          // 管理员进入管理后台，其他角色进入项目列表
          navigate(result.user?.role === 'admin' ? '/admin' : '/dashboard');
        }, 100);
      } else {
        setError(result.message);
      }
    } catch (error) {
      console.error('Login error:', error);
      setError('登录失败，请稍后重试');
    } finally {
      setIsLoading(false);
    }
  };

  const handleForgotPassword = () => {
    if (onForgotPassword) {
      onForgotPassword();
    } else {
      navigate('/forgot-password');
    }
  };

  const handleSwitchToRegister = () => {
    if (onSwitchToRegister) {
      onSwitchToRegister();
    }
  };

  const handleClose = () => {
    setError('');
    setUsername('');
    setPassword('');
    onClose();
  };

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title="登录">
      <form className="login-form" onSubmit={handleSubmit}>
        {error && (
          <div className="login-error-message">
            {error}
          </div>
        )}

        <div className="login-form-group">
          <label className="login-label" htmlFor="login-username">
            用户名 / 邮箱
          </label>
          <input
            id="login-username"
            type="text"
            className="login-input"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="请输入用户名或邮箱"
            autoComplete="username"
            disabled={isLoading}
            required
          />
        </div>

        <div className="login-form-group">
          <label className="login-label" htmlFor="login-password">
            密码
          </label>
          <div className="login-password-wrapper">
            <input
              id="login-password"
              type={showPassword ? 'text' : 'password'}
              className="login-input login-password-input"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="请输入密码"
              autoComplete="current-password"
              disabled={isLoading}
              required
            />
            <button
              type="button"
              className="login-password-toggle"
              onClick={() => setShowPassword(!showPassword)}
              aria-label={showPassword ? '隐藏密码' : '显示密码'}
              disabled={isLoading}
            >
              {showPassword ? '🙈' : '👁️'}
            </button>
          </div>
        </div>

        <div className="login-options">
          <button
            type="button"
            className="login-forgot-password"
            onClick={handleForgotPassword}
            disabled={isLoading}
          >
            忘记密码？
          </button>
        </div>

        <button 
          type="submit" 
          className="login-submit-button"
          disabled={isLoading}
        >
          {isLoading ? '登录中...' : '登录'}
        </button>

        <div className="login-divider">
          <span className="login-divider-text">还没有账号？</span>
        </div>

        <button
          type="button"
          className="login-register-button"
          onClick={handleSwitchToRegister}
          disabled={isLoading}
        >
          注册新账号
        </button>
      </form>
    </Modal>
  );
};

export default LoginModal;
