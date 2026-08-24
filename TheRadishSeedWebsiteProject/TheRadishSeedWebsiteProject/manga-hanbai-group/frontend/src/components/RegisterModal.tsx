import React, { useEffect, useState } from 'react';
import Modal from './Modal';
import { register, verifyEmail, resendVerification } from '../api/auth';
import { validateInviteCode } from '../api/inviteCodes';

interface RegisterModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSwitchToLogin?: () => void;
}

type RegisterStep = 'form' | 'code' | 'success';

const RegisterModal: React.FC<RegisterModalProps> = ({
  isOpen,
  onClose,
  onSwitchToLogin
}) => {
  const [step, setStep] = useState<RegisterStep>('form');
  const [formData, setFormData] = useState({
    username: '',
    email: '',
    password: '',
    confirmPassword: '',
    inviteCode: ''
  });
  const [code, setCode] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  // 实时校验：字段失焦（touched）后，输入即实时校验并提示
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [successMessage, setSuccessMessage] = useState('');
  const [resendCountdown, setResendCountdown] = useState(0);

  useEffect(() => {
    if (resendCountdown <= 0) return;
    const timer = setTimeout(() => setResendCountdown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [resendCountdown]);

  // 验证邮箱格式
  const validateEmail = (email: string): boolean => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  // 验证密码强度
  const validatePassword = (password: string): boolean => {
    const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
    return passwordRegex.test(password);
  };

  // 验证表单
  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!formData.username) {
      newErrors.username = '请输入用户名';
    } else if (formData.username.length < 3) {
      newErrors.username = '用户名至少 3 个字符';
    }

    if (!formData.email) {
      newErrors.email = '请输入邮箱';
    } else if (!validateEmail(formData.email)) {
      newErrors.email = '请输入有效的邮箱地址';
    }

    if (!formData.password) {
      newErrors.password = '请输入密码';
    } else if (!validatePassword(formData.password)) {
      newErrors.password = '密码至少8位，包含大小写字母、数字和特殊符号';
    }

    if (!formData.confirmPassword) {
      newErrors.confirmPassword = '请确认密码';
    } else if (formData.confirmPassword !== formData.password) {
      newErrors.confirmPassword = '两次输入的密码不一致';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // 验证单个字段（用于 blur / 实时校验）
  const validateField = (name: string, value: string): string => {
    if (name === 'username') {
      if (!value.trim()) return '请输入用户名';
      if (value.trim().length < 3) return '用户名至少 3 个字符';
      return '';
    }
    if (name === 'email') {
      if (!value.trim()) return '请输入邮箱';
      if (!validateEmail(value.trim())) return '请输入有效的邮箱地址';
      return '';
    }
    if (name === 'password') {
      if (!value) return '请输入密码';
      if (!validatePassword(value)) return '密码至少8位，包含大小写字母、数字和特殊符号';
      return '';
    }
    if (name === 'confirmPassword') {
      if (!value) return '请确认密码';
      if (value !== formData.password) return '两次输入的密码不一致';
      return '';
    }
    return '';
  };

  // 处理输入变化
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));

    // 已失焦过的字段：输入时实时校验
    if (touched[name]) {
      setErrors(prev => ({
        ...prev,
        [name]: validateField(name, value)
      }));
    }
  };

  // 失焦时标记 touched 并校验
  const handleFieldBlur = (name: keyof typeof formData) => {
    setTouched(prev => ({ ...prev, [name]: true }));
    setErrors(prev => ({
      ...prev,
      [name]: validateField(name, formData[name] || '')
    }));
  };

  // Step 1: 提交注册，后端发送验证码
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    // 选填邀请码：非空时先校验
    if (formData.inviteCode.trim()) {
      try {
        const check = await validateInviteCode(formData.inviteCode.trim());
        if (!check.valid) {
          setErrors({ inviteCode: check.message });
          return;
        }
      } catch {
        // 校验接口失败不阻断，由后端最终校验
      }
    }

    setIsLoading(true);
    setErrors({});
    setSuccessMessage('');

    try {
      await register({
        username: formData.username,
        email: formData.email,
        password: formData.password,
        inviteCode: formData.inviteCode.trim() || undefined,
      });
      setStep('code');
      setResendCountdown(60);
    } catch (error: any) {
      const message = error.response?.data?.message || error.response?.data?.error || '注册失败，请稍后重试';
      setErrors({ general: Array.isArray(message) ? message.join('，') : message });
    } finally {
      setIsLoading(false);
    }
  };

  // Step 2: 提交验证码
  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();

    if (code.length !== 6) {
      setErrors({ code: '请输入6位验证码' });
      return;
    }

    setIsLoading(true);
    setErrors({});

    try {
      await verifyEmail(code);
      setStep('success');
      setSuccessMessage('邮箱验证成功，请登录！');
    } catch (error: any) {
      const message = error.response?.data?.message || '验证失败，请重试';
      setErrors({ code: Array.isArray(message) ? message.join('，') : message });
    } finally {
      setIsLoading(false);
    }
  };

  // 重新发送验证码（60s 倒计时）
  const handleResend = async () => {
    if (resendCountdown > 0) return;
    setErrors({});
    setSuccessMessage('');

    try {
      await resendVerification(formData.email);
      setResendCountdown(60);
      setSuccessMessage('验证码已重新发送');
    } catch (error: any) {
      const message = error.response?.data?.message || '发送失败，请稍后重试';
      setErrors({ code: Array.isArray(message) ? message.join('，') : message });
    }
  };

  // 切换到登录
  const handleSwitchToLogin = () => {
    if (onSwitchToLogin) {
      onSwitchToLogin();
    }
  };

  // 关闭模态框
  const handleClose = () => {
    setStep('form');
    setFormData({
      username: '',
      email: '',
      password: '',
      confirmPassword: '',
      inviteCode: ''
    });
    setCode('');
    setErrors({});
    setTouched({});
    setSuccessMessage('');
    setResendCountdown(0);
    onClose();
  };

  const modalTitle = step === 'form' ? '注册' : step === 'code' ? '邮箱验证' : '注册成功';

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title={modalTitle}>
      {step === 'form' && (
        <form className="register-form" onSubmit={handleSubmit} noValidate>
          {errors.general && (
            <div className="register-error-message">
              {errors.general}
            </div>
          )}

          <div className="register-form-group">
            <label className="register-label" htmlFor="register-username">
              用户名 <span className="required">*</span>
            </label>
            <input
              id="register-username"
              type="text"
              name="username"
              className={`register-input ${errors.username ? 'error' : ''}`}
              value={formData.username}
              onChange={handleInputChange}
              onBlur={() => handleFieldBlur('username')}
              placeholder="请输入用户名"
              autoComplete="username"
              disabled={isLoading}
              required
            />
            {errors.username && (
              <div className="register-error">{errors.username}</div>
            )}
          </div>

          <div className="register-form-group">
            <label className="register-label" htmlFor="register-email">
              邮箱 <span className="required">*</span>
            </label>
            <input
              id="register-email"
              type="email"
              name="email"
              className={`register-input ${errors.email ? 'error' : ''}`}
              value={formData.email}
              onChange={handleInputChange}
              onBlur={() => handleFieldBlur('email')}
              placeholder="请输入邮箱地址"
              autoComplete="email"
              disabled={isLoading}
              required
            />
            {errors.email && (
              <div className="register-error">{errors.email}</div>
            )}
          </div>

          <div className="register-form-group">
            <label className="register-label" htmlFor="register-password">
              密码 <span className="required">*</span>
            </label>
            <div className="register-password-wrapper">
              <input
                id="register-password"
                type={showPassword ? 'text' : 'password'}
                name="password"
                className={`register-input register-password-input ${errors.password ? 'error' : ''}`}
                value={formData.password}
                onChange={handleInputChange}
                onBlur={() => handleFieldBlur('password')}
                placeholder="请输入密码"
                autoComplete="new-password"
                disabled={isLoading}
                required
              />
              <button
                type="button"
                className="register-password-toggle"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? '隐藏密码' : '显示密码'}
                disabled={isLoading}
              >
                {showPassword ? '🙈' : '👁️'}
              </button>
            </div>
            {errors.password && (
              <div className="register-error">{errors.password}</div>
            )}
          </div>

          <div className="register-form-group">
            <label className="register-label" htmlFor="register-confirm-password">
              确认密码 <span className="required">*</span>
            </label>
            <div className="register-password-wrapper">
              <input
                id="register-confirm-password"
                type={showConfirmPassword ? 'text' : 'password'}
                name="confirmPassword"
                className={`register-input register-password-input ${errors.confirmPassword ? 'error' : ''}`}
                value={formData.confirmPassword}
                onChange={handleInputChange}
                onBlur={() => handleFieldBlur('confirmPassword')}
                placeholder="请再次输入密码"
                autoComplete="new-password"
                disabled={isLoading}
                required
              />
              <button
                type="button"
                className="register-password-toggle"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                aria-label={showConfirmPassword ? '隐藏密码' : '显示密码'}
                disabled={isLoading}
              >
                {showConfirmPassword ? '🙈' : '👁️'}
              </button>
            </div>
            {errors.confirmPassword && (
              <div className="register-error">{errors.confirmPassword}</div>
            )}
          </div>

          <div className="register-form-group">
            <label className="register-label" htmlFor="register-invite-code">
              邀请码 <span className="optional">（选填）</span>
            </label>
            <input
              id="register-invite-code"
              type="text"
              name="inviteCode"
              className={`register-input ${errors.inviteCode ? 'error' : ''}`}
              value={formData.inviteCode}
              onChange={handleInputChange}
              placeholder="如有邀请码请填写"
              autoComplete="off"
              disabled={isLoading}
            />
            {errors.inviteCode && (
              <div className="register-error">{errors.inviteCode}</div>
            )}
          </div>

          <button
            type="submit"
            className="register-submit-button"
            disabled={isLoading}
          >
            {isLoading ? '注册中...' : '注册'}
          </button>

          <div className="register-divider">
            <span className="register-divider-text">已有账号？</span>
          </div>

          <button
            type="button"
            className="register-login-button"
            onClick={handleSwitchToLogin}
            disabled={isLoading}
          >
            立即登录
          </button>
        </form>
      )}

      {step === 'code' && (
        <form className="register-form" onSubmit={handleVerify}>
          <div className="register-code-info">
            <p>验证码已发送至 <strong>{formData.email}</strong></p>
            <p>请在 10 分钟内完成验证。</p>
          </div>

          {errors.general && (
            <div className="register-error-message">
              {errors.general}
            </div>
          )}

          {successMessage && (
            <div className="register-success-message">
              {successMessage}
            </div>
          )}

          <div className="register-form-group">
            <label className="register-label" htmlFor="register-code">
              验证码 <span className="required">*</span>
            </label>
            <input
              id="register-code"
              type="text"
              name="code"
              className={`register-input register-code-input ${errors.code ? 'error' : ''}`}
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
              placeholder="请输入6位验证码"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              disabled={isLoading}
              required
            />
            {errors.code && (
              <div className="register-error">{errors.code}</div>
            )}
          </div>

          <button
            type="submit"
            className="register-submit-button"
            disabled={isLoading}
          >
            {isLoading ? '验证中...' : '验证邮箱'}
          </button>

          <button
            type="button"
            className="register-resend-button"
            onClick={handleResend}
            disabled={resendCountdown > 0 || isLoading}
          >
            {resendCountdown > 0 ? `重新发送(${resendCountdown}s)` : '重新发送验证码'}
          </button>

          <div className="register-divider">
            <span className="register-divider-text">已有账号？</span>
          </div>

          <button
            type="button"
            className="register-login-button"
            onClick={handleSwitchToLogin}
            disabled={isLoading}
          >
            立即登录
          </button>
        </form>
      )}

      {step === 'success' && (
        <div className="register-form">
          <div className="register-success-message">
            {successMessage}
          </div>
          <button
            type="button"
            className="register-submit-button"
            onClick={handleSwitchToLogin}
          >
            去登录
          </button>
        </div>
      )}
    </Modal>
  );
};

export default RegisterModal;
