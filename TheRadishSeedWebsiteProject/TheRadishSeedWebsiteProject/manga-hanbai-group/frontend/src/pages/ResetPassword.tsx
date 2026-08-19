import React, { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { resetPassword } from '../api/auth';

const ResetPassword: React.FC = () => {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setMessage('');

    if (newPassword.length < 8) {
      setError('密码长度至少 8 位');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('两次输入的密码不一致');
      return;
    }
    if (!token) {
      setError('缺少重置令牌，请从邮件中的链接访问本页');
      return;
    }

    setLoading(true);
    try {
      await resetPassword(token, newPassword);
      setMessage('密码重置成功，请使用新密码登录');
      setTimeout(() => navigate('/login'), 1500);
    } catch (err: any) {
      const msg = err.response?.data?.message || '重置失败，链接可能已过期，请重新申请';
      setError(Array.isArray(msg) ? msg.join('，') : msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-container">
      <div className="card">
        <h1 className="mb-6" style={{ textAlign: 'center' }}>重置密码</h1>
        {message && (
          <div className="mb-4" style={{ color: 'green' }}>{message}</div>
        )}
        {error && (
          <div className="mb-4" style={{ color: 'red' }}>{error}</div>
        )}
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="new-password">新密码</label>
            <input
              id="new-password"
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              required
              disabled={loading}
              autoComplete="new-password"
              placeholder="至少 8 位"
            />
          </div>
          <div className="form-group">
            <label htmlFor="confirm-password">确认新密码</label>
            <input
              id="confirm-password"
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
              disabled={loading}
              autoComplete="new-password"
              placeholder="再次输入新密码"
            />
          </div>
          <button
            type="submit"
            className="btn btn-primary btn-block"
            disabled={loading}
          >
            {loading ? '提交中...' : '重置密码'}
          </button>
        </form>
        <div className="mt-4" style={{ textAlign: 'center' }}>
          <Link to="/login">返回登录</Link>
        </div>
      </div>
    </div>
  );
};

export default ResetPassword;
