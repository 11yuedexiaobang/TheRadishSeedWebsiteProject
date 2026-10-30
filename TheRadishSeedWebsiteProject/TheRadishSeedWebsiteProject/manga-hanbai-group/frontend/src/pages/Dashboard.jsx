import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getMyMangas } from '../api/manga';
import { useAuth } from '../contexts/AuthContext';
import Navbar from '../components/Navbar.tsx';

const ROLE_LABEL = { admin: '管理员', manager: '组长', member: '成员' };

const statusLabel = (status) => {
  if (status === 'ongoing') return '连载中';
  if (status === 'completed') return '已完结';
  if (status === 'paused') return '暂停';
  return status || '';
};

const Dashboard = () => {
  const [mangas, setMangas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/');
      return;
    }
    fetchMangas();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAuthenticated, navigate]);

  const fetchMangas = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getMyMangas(1, 100);
      setMangas(res.data || []);
    } catch (err) {
      console.error('Failed to fetch my mangas:', err);
      setError('加载作品失败，请稍后重试');
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const ongoing = mangas.filter((m) => m.status === 'ongoing').length;
  const completed = mangas.filter((m) => m.status === 'completed').length;

  const renderStats = () => (
    <div className="dash-stats">
      <div className="dash-stat-card">
        <div className="dash-stat-icon">📚</div>
        <div className="dash-stat-body"><div className="dash-stat-value">{mangas.length}</div><div className="dash-stat-label">作品总数</div></div>
      </div>
      <div className="dash-stat-card">
        <div className="dash-stat-icon">🔥</div>
        <div className="dash-stat-body"><div className="dash-stat-value">{ongoing}</div><div className="dash-stat-label">连载中</div></div>
      </div>
      <div className="dash-stat-card">
        <div className="dash-stat-icon">✅</div>
        <div className="dash-stat-body"><div className="dash-stat-value">{completed}</div><div className="dash-stat-label">已完结</div></div>
      </div>
      <div className="dash-stat-card">
        <div className="dash-stat-icon">🎭</div>
        <div className="dash-stat-body"><div className="dash-stat-value">{ROLE_LABEL[user?.role || 'member']}</div><div className="dash-stat-label">我的角色</div></div>
      </div>
    </div>
  );

  const renderMangas = () => {
    if (loading) {
      return <div className="dash-loading"><div className="loading-spinner"></div><p>加载中...</p></div>;
    }
    if (error) {
      return (
        <div className="dash-empty">
          <p>{error}</p>
          <button className="dash-btn dash-btn-primary" onClick={fetchMangas}>重试</button>
        </div>
      );
    }
    if (mangas.length === 0) {
      return <div className="dash-empty"><div className="dash-empty-icon">📚</div><p>暂无作品</p></div>;
    }
    return (
      <div className="pd-manga-grid">
        {mangas.map((manga) => (
          <div key={manga.id} className="pd-manga-card" onClick={() => navigate(`/manga/${manga.id}`)}>
            <div className="pd-manga-cover">
              <img
                src={manga.coverImage || `https://picsum.photos/seed/manga${manga.id}/300/400`}
                alt={manga.title}
                loading="lazy"
              />
              <span className={`manga-status-badge ${manga.status === 'completed' ? 'status-completed' : 'status-in-progress'}`}>
                {statusLabel(manga.status)}
              </span>
            </div>
            <div className="pd-manga-title">{manga.title}</div>
            <div className="pd-manga-meta">共 {manga.chapters || 0} 话</div>
          </div>
        ))}
      </div>
    );
  };

  return (
    <div className="dash-page">
      <Navbar />
      <div className="container pd-page">
        <div className="dash-header">
          <div className="dash-header-left">
            <h1 className="dash-title">欢迎回来，{user?.name || user?.username}</h1>
            <p className="dash-subtitle">这是你的作品空间，查看每一部漫画的详情与制作进度</p>
          </div>
          <div className="dash-header-right">
            <button onClick={() => navigate('/')} className="dash-btn dash-btn-ghost">返回首页</button>
            {isAdmin && (
              <button onClick={() => navigate('/admin')} className="dash-btn dash-btn-dark">进入管理后台</button>
            )}
            <button onClick={handleLogout} className="dash-btn dash-btn-ghost">退出登录</button>
          </div>
        </div>

        {renderStats()}

        <h2 className="dash-section-title">作品列表</h2>
        {renderMangas()}
      </div>
    </div>
  );
};

export default Dashboard;
