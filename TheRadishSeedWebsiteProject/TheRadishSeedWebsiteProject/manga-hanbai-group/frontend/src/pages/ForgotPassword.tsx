import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { forgotPassword } from '../api/auth';

const ForgotPassword: React.FC = () => {
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setLoading(true);

    try {
      await forgotPassword(email);
      setMessage('重置邮件已发送，请查收邮箱。若未收到，请检查垃圾箱或联系管理员。');
      setEmail('');
    } catch (err: any) {
      const msg = err.response?.data?.message || '发送失败，请稍后重试';
      setError(Array.isArray(msg) ? msg.join('，') : msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-container">
      <div className="card">
        <h1 className="mb-6" style={{ textAlign: 'center' }}>忘记密码</h1>
        {message && (
          <div className="mb-4" style={{ color: 'green' }}>{message}</div>
        )}
        {error && (
          <div className="mb-4" style={{ color: 'red' }}>{error}</div>
        )}
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="forgot-email">注册邮箱</label>
            <input
              id="forgot-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              disabled={loading}
              autoComplete="email"
              placeholder="请输入注册时使用的邮箱"
            />
          </div>
          <button
            type="submit"
            className="btn btn-primary btn-block"
            disabled={loading}
          >
            {loading ? '发送中...' : '发送重置邮件'}
          </button>
        </form>
        <div className="mt-4" style={{ textAlign: 'center' }}>
          <Link to="/login">返回登录</Link>
        </div>
      </div>
    </div>
  );
};

export default ForgotPassword;
