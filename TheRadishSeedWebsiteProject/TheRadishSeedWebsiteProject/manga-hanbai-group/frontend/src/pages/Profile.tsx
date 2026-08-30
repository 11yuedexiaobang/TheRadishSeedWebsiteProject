import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { updateProfile } from '../api/user';
import Navbar from '../components/Navbar.tsx';

const ROLE_LABEL: Record<string, string> = {
  admin: '管理员',
  manager: '组长',
  member: '成员',
};

const Profile: React.FC = () => {
  const { user, refreshProfile } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState(user?.name || '');
  const [avatar, setAvatar] = useState(user?.avatar || '');
  const [avatarPreview, setAvatarPreview] = useState(user?.avatar || '');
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

  const initial = (user?.name || user?.username || '?').charAt(0).toUpperCase();

  return (
    <div className="dash-page">
      <Navbar />
      <div className="profile-page">
        <div className="profile-wrap">
          <button onClick={() => navigate('/')} className="dash-btn dash-btn-ghost profile-back">
            ← 返回首页
          </button>

          <div className="card profile-card">
            <div className="profile-head">
              <div className="profile-avatar">
                {avatarPreview ? (
                  <img
                    src={avatarPreview}
                    alt="头像"
                    onError={() => setAvatarPreview('')}
                  />
                ) : (
                  <span>{initial}</span>
                )}
              </div>
              <div>
                <h1 className="dash-title">个人资料</h1>
                <p className="dash-subtitle">
                  {user?.username} · {ROLE_LABEL[user?.role || 'member']}
                </p>
              </div>
            </div>

            <div className="profile-section-title">账号信息</div>
            <div className="profile-field">
              <label>用户名（不可修改）</label>
              <input value={user?.username || ''} disabled />
            </div>
            <div className="profile-field">
              <label>邮箱（不可修改）</label>
              <input value={user?.email || ''} disabled />
            </div>

            <div className="profile-section-title">可编辑</div>
            <form onSubmit={handleSubmit} noValidate>
              <div className="profile-field">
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
              <div className="profile-field">
                <label htmlFor="profile-avatar">头像 URL</label>
                <input
                  id="profile-avatar"
                  type="url"
                  value={avatar}
                  onChange={(e) => {
                    setAvatar(e.target.value);
                    setAvatarPreview(e.target.value);
                  }}
                  placeholder="https://example.com/avatar.png"
                />
              </div>

              {message && <div className="profile-msg success">{message}</div>}
              {error && <div className="profile-msg error">{error}</div>}

              <button type="submit" className="dash-btn dash-btn-primary dash-btn-block" disabled={loading}>
                {loading ? '保存中...' : '保存修改'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Profile;
