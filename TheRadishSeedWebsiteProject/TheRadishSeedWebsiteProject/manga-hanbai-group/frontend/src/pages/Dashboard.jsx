import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { getProjects } from '../api/project';
import { useAuth } from '../contexts/AuthContext';

const Dashboard = () => {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }

    fetchProjects();
  }, [isAuthenticated, navigate]);

  const fetchProjects = async () => {
    try {
      const data = await getProjects();
      setProjects(data);
    } catch (error) {
      console.error('Failed to fetch projects:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  if (loading) {
    return <div>加载中...</div>;
  }

  return (
    <div className="container mt-6">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
        <h1>欢迎, {user?.name || user?.username}</h1>
        <button onClick={handleLogout} className="btn btn-secondary">
          退出登录
        </button>
      </div>

      <h2 className="mb-4">我的项目</h2>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '1rem' }}>
        {projects.map((project) => (
          <div key={project.id} className="card">
            <h3>{project.name}</h3>
            <p className="mb-2" style={{ fontSize: '0.9rem', color: '#666' }}>
              {project.description || '暂无描述'}
            </p>
            <div style={{ fontSize: '0.8rem', color: '#999', marginBottom: '1rem' }}>
              负责人: {project.manager.name || project.manager.username}
            </div>
            <div style={{ fontSize: '0.8rem', color: '#999', marginBottom: '1rem' }}>
              漫画数量: {project.mangas.length} | 状态: {project.status}
            </div>
            <Link to={`/project/${project.id}`} className="btn btn-primary">
              查看详情
            </Link>
          </div>
        ))}
      </div>

      {isAdmin && (
        <div className="mt-6">
          <Link to="/admin/review" className="btn btn-primary">
            审核管理
          </Link>
        </div>
      )}
    </div>
  );
};

export default Dashboard;
