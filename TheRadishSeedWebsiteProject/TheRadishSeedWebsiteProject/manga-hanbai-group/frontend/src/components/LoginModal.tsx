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

type FieldName = 'username' | 'password';

const LoginModal: React.FC<LoginModalProps> = ({
  isOpen,
  onClose,
  onSwitchToRegister,
  onForgotPassword,
}) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  // 实时校验：字段失焦（touched）后，输入即实时校验并提示
  const [touched, setTouched] = useState<Record<FieldName, boolean>>({ username: false, password: false });
  const [fieldErrors, setFieldErrors] = useState<Record<FieldName, string>>({ username: '', password: '' });

  const { login } = useAuth();
  const navigate = useNavigate();

  const validateField = (name: FieldName, value: string): string => {
    if (name === 'username' && !value.trim()) return '请输入用户名或邮箱';
    if (name === 'password' && !value) return '请输入密码';
    return '';
  };

  const getValue = (name: FieldName): string => (name === 'username' ? username : password);

  const handleFieldChange = (name: FieldName, value: string) => {
    if (name === 'username') setUsername(value);
    else setPassword(value);
    // 已失焦过的字段：输入时实时校验
    if (touched[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: validateField(name, value) }));
    }
  };

  const handleFieldBlur = (name: FieldName) => {
    setTouched((prev) => ({ ...prev, [name]: true }));
    setFieldErrors((prev) => ({ ...prev, [name]: validateField(name, getValue(name)) }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const newErrors = {
      username: validateField('username', username),
      password: validateField('password', password),
    };
    setFieldErrors(newErrors);
    setTouched({ username: true, password: true });
    if (newErrors.username || newErrors.password) return;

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
    setTouched({ username: false, password: false });
    setFieldErrors({ username: '', password: '' });
    onClose();
  };

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title="登录">
      <form className="login-form" onSubmit={handleSubmit} noValidate>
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
            className={`login-input ${fieldErrors.username ? 'error' : ''}`}
            value={username}
            onChange={(e) => handleFieldChange('username', e.target.value)}
            onBlur={() => handleFieldBlur('username')}
            placeholder="请输入用户名或邮箱"
            autoComplete="username"
            disabled={isLoading}
            required
          />
          {fieldErrors.username && (
            <div className="login-error">{fieldErrors.username}</div>
          )}
        </div>

        <div className="login-form-group">
          <label className="login-label" htmlFor="login-password">
            密码
          </label>
          <div className="login-password-wrapper">
            <input
              id="login-password"
              type={showPassword ? 'text' : 'password'}
              className={`login-input login-password-input ${fieldErrors.password ? 'error' : ''}`}
              value={password}
              onChange={(e) => handleFieldChange('password', e.target.value)}
              onBlur={() => handleFieldBlur('password')}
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
          {fieldErrors.password && (
            <div className="login-error">{fieldErrors.password}</div>
          )}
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
