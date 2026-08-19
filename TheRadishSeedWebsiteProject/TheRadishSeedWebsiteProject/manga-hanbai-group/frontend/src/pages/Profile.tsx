import React, { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { updateProfile } from '../api/user';

const Profile: React.FC = () => {
  const { user, refreshProfile } = useAuth();
  const [name, setName] = useState(user?.name || '');
  const [avatar, setAvatar] = useState(user?.avatar || '');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setLoading(true);

    try {
      await updateProfile({ name, avatar });
      await refreshProfile();
      setMessage('资料已更新');
    } catch (err: any) {
      const msg = err.response?.data?.message || '更新失败，请稍后重试';
      setError(Array.isArray(msg) ? msg.join('，') : msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-container">
      <div className="card">
        <h1 className="mb-6" style={{ textAlign: 'center' }}>个人资料</h1>

        {user?.avatar && (
          <div style={{ textAlign: 'center', marginBottom: '1rem' }}>
            <img
              src={user.avatar}
              alt="头像"
              style={{ width: 96, height: 96, borderRadius: '50%', objectFit: 'cover' }}
            />
          </div>
        )}

        <div className="form-group">
          <label>用户名（不可修改）</label>
          <input value={user?.username || ''} disabled />
        </div>
        <div className="form-group">
          <label>邮箱（不可修改）</label>
          <input value={user?.email || ''} disabled />
        </div>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="profile-name">昵称</label>
            <input
              id="profile-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="你的昵称"
              maxLength={50}
            />
          </div>
          <div className="form-group">
            <label htmlFor="profile-avatar">头像 URL</label>
            <input
              id="profile-avatar"
              type="url"
              value={avatar}
              onChange={(e) => setAvatar(e.target.value)}
              placeholder="https://example.com/avatar.png"
            />
          </div>

          {message && (
            <div className="mb-4" style={{ color: 'green' }}>{message}</div>
          )}
          {error && (
            <div className="mb-4" style={{ color: 'red' }}>{error}</div>
          )}

          <button
            type="submit"
            className="btn btn-primary btn-block"
            disabled={loading}
          >
            {loading ? '保存中...' : '保存'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default Profile;
