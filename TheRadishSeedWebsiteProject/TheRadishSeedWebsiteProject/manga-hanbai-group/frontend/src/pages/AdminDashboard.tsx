import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import InviteCodeGenerator from '../components/InviteCodeGenerator';
import CarouselManager from '../components/CarouselManager';
import AddMangaModal from '../components/AddMangaModal';
import EditMangaModal from '../components/EditMangaModal';
import { getMangas, deleteManga, Manga } from '../api/manga';
import { getUsers, AdminUser } from '../api/user';
import { getApplications, updateApplication, Application } from '../api/application';
import { getSubmissions, reviewSubmission, SUBMISSION_STAGE_LABEL, Submission } from '../api/submission';
import { getProjects, Project } from '../api/project';
import { getPublicSettings, updateSettings } from '../api/settings';
import { uploadImage } from '../api/upload';
import { toast } from '../services/toast';

const ROLE_LABEL: Record<string, string> = {
  admin: '管理员',
  manager: '组长',
  member: '成员',
};

const SUBMISSION_TYPE_LABEL: Record<string, string> = {
  translation: '翻译',
  proofreading: '校对',
  typesetting: '排版',
  cleaning: '修图',
};

const formatDate = (d?: string) => (d ? new Date(d).toLocaleDateString('zh-CN') : '-');

const AdminDashboard: React.FC = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [activeMenu, setActiveMenu] = useState('overview');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  const [mangas, setMangas] = useState<Manga[]>([]);
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [applications, setApplications] = useState<Application[]>([]);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [settings, setSettings] = useState({ siteName: '', siteDescription: '', joinQrImageUrl: '' });
  const [qrUploading, setQrUploading] = useState(false);
  const [settingsSaving, setSettingsSaving] = useState(false);
  const [addMangaOpen, setAddMangaOpen] = useState(false);
  const [editManga, setEditManga] = useState<Manga | null>(null);
  const [expandedSub, setExpandedSub] = useState<string | null>(null);

  const loadAll = async () => {
    try {
      const [mangaRes, usersRes, appsRes, subsRes, projectsRes] = await Promise.allSettled([
        getMangas({ page: 1, limit: 100 }),
        getUsers(),
        getApplications(1, 100),
        getSubmissions(1, 100),
        getProjects(1, 100),
      ]);
      if (mangaRes.status === 'fulfilled') setMangas(mangaRes.value.data);
      if (usersRes.status === 'fulfilled') setUsers(usersRes.value);
      if (appsRes.status === 'fulfilled') setApplications(appsRes.value.data);
      if (subsRes.status === 'fulfilled') setSubmissions(subsRes.value.data);
      if (projectsRes.status === 'fulfilled') setProjects(projectsRes.value);
    } catch {
      toast.error('加载数据失败');
    }
  };

  useEffect(() => {
    loadAll();
    getPublicSettings()
      .then((s) => setSettings(s))
      .catch(() => {});
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const handleDeleteManga = async (id: string) => {
    if (!window.confirm('确定删除该漫画吗？')) return;
    try {
      await deleteManga(id);
      toast.success('已删除');
      loadAll();
    } catch {
      toast.error('删除失败');
    }
  };

  const handleAddManga = () => {
    setAddMangaOpen(true);
  };

  const handleApplicationDecision = async (id: string, status: 'approved' | 'rejected') => {
    try {
      await updateApplication(id, { status });
      toast.success(status === 'approved' ? '申请已通过' : '申请已拒绝');
      loadAll();
    } catch {
      toast.error('操作失败');
    }
  };

  const handleSubmissionDecision = async (id: string, approve: boolean) => {
    let feedback = '';
    if (!approve) {
      feedback = window.prompt('请输入驳回反馈（可留空）') || '';
    }
    try {
      await reviewSubmission(id, { approve, feedback });
      toast.success(approve ? '已通过，稿件进入下一阶段' : '已驳回');
      loadAll();
    } catch (error: any) {
      toast.error(error.response?.data?.message || '操作失败');
    }
  };

  const menuItems = [
    { id: 'overview', label: '概览', icon: '📊' },
    { id: 'mangas', label: '漫画管理', icon: '📚' },
    { id: 'users', label: '用户管理', icon: '👥' },
    { id: 'carousel', label: '轮播图管理', icon: '🖼️' },
    { id: 'invite-codes', label: '邀请码管理', icon: '🔑' },
    { id: 'applications', label: '申请审核', icon: '📝' },
    { id: 'submissions', label: '稿件审核', icon: '📄' },
    { id: 'settings', label: '系统设置', icon: '⚙️' },
  ];

  const pendingApplications = applications.filter((a) => a.status === 'pending');
  const pendingSubmissions = submissions.filter((s) => s.status !== 'approved' && s.status !== 'rejected');

  const renderOverview = () => (
    <div className="admin-overview">
      <div className="admin-stats-grid">
        <div className="admin-stat-card">
          <div className="admin-stat-icon">📚</div>
          <div className="admin-stat-content">
            <h3>{mangas.length}</h3>
            <p>漫画作品</p>
          </div>
        </div>
        <div className="admin-stat-card">
          <div className="admin-stat-icon">👥</div>
          <div className="admin-stat-content">
            <h3>{users.length}</h3>
            <p>注册用户</p>
          </div>
        </div>
        <div className="admin-stat-card">
          <div className="admin-stat-icon">📝</div>
          <div className="admin-stat-content">
            <h3>{pendingApplications.length}</h3>
            <p>待审核申请</p>
          </div>
        </div>
        <div className="admin-stat-card">
          <div className="admin-stat-icon">📄</div>
          <div className="admin-stat-content">
            <h3>{pendingSubmissions.length}</h3>
            <p>待审核稿件</p>
          </div>
        </div>
      </div>

      <div className="admin-recent-section">
        <div className="admin-recent-card">
          <h3>最近更新漫画</h3>
          <div className="admin-recent-list">
            {mangas.slice(0, 5).map((manga) => (
              <div key={manga.id} className="admin-recent-item">
                <span className="admin-recent-title">{manga.title}</span>
                <span className="admin-recent-date">{formatDate(manga.updatedAt)}</span>
              </div>
            ))}
            {mangas.length === 0 && <p style={{ color: '#999', fontSize: '0.9rem' }}>暂无漫画</p>}
          </div>
        </div>

        <div className="admin-recent-card">
          <h3>待处理申请</h3>
          <div className="admin-recent-list">
            {pendingApplications.slice(0, 5).map((app) => (
              <div key={app.id} className="admin-recent-item">
                <span className="admin-recent-title">{app.user?.username} - {app.project?.name}</span>
                <span className="admin-recent-status pending">待审核</span>
              </div>
            ))}
            {pendingApplications.length === 0 && <p style={{ color: '#999', fontSize: '0.9rem' }}>暂无待处理申请</p>}
          </div>
        </div>
      </div>
    </div>
  );

  const renderMangas = () => (
    <div className="admin-table-section">
      <div className="admin-table-header">
        <h3>漫画列表</h3>
        <button className="admin-btn admin-btn-primary" onClick={handleAddManga}>添加漫画</button>
      </div>
      <div className="admin-table-container">
        <table className="admin-table">
          <thead>
            <tr>
              <th>标题</th>
              <th>原作</th>
              <th>状态</th>
              <th>章节</th>
              <th>最后更新</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            {mangas.map((manga) => (
              <tr key={manga.id}>
                <td>{manga.title}</td>
                <td>{manga.author || '-'}</td>
                <td>
                  <span className={`admin-status-badge ${manga.status === 'completed' ? 'completed' : 'active'}`}>
                    {manga.status}
                  </span>
                </td>
                <td>{manga.chapters}</td>
                <td>{formatDate(manga.updatedAt)}</td>
                <td>
                  <div className="admin-table-actions">
                    <button className="admin-action-btn edit" onClick={() => navigate(`/manga/${manga.id}`)}>查看</button>
                    <button className="admin-action-btn edit" onClick={() => setEditManga(manga)}>编辑</button>
                    <button className="admin-action-btn delete" onClick={() => handleDeleteManga(manga.id)}>删除</button>
                  </div>
                </td>
              </tr>
            ))}
            {mangas.length === 0 && (
              <tr><td colSpan={6} className="empty-cell">暂无漫画，请先添加</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );

  const renderUsers = () => (
    <div className="admin-table-section">
      <div className="admin-table-header">
        <h3>用户列表</h3>
      </div>
      <div className="admin-table-container">
        <table className="admin-table">
          <thead>
            <tr>
              <th>用户名</th>
              <th>邮箱</th>
              <th>角色</th>
              <th>注册时间</th>
            </tr>
          </thead>
          <tbody>
            {users.map((u) => (
              <tr key={u.id}>
                <td>{u.username}</td>
                <td>{u.email}</td>
                <td>
                  <span className={`admin-status-badge ${u.role === 'admin' ? 'active' : ''}`}>
                    {ROLE_LABEL[u.role] || u.role}
                  </span>
                </td>
                <td>{formatDate(u.createdAt)}</td>
              </tr>
            ))}
            {users.length === 0 && (
              <tr><td colSpan={4} className="empty-cell">暂无用户</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );

  const renderApplications = () => (
    <div className="admin-table-section">
      <div className="admin-table-header">
        <h3>申请列表</h3>
      </div>
      <div className="admin-table-container">
        <table className="admin-table">
          <thead>
            <tr>
              <th>申请人</th>
              <th>项目</th>
              <th>技能</th>
              <th>申请日期</th>
              <th>状态</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            {applications.map((app) => (
              <tr key={app.id}>
                <td>{app.user?.username || '-'}</td>
                <td>{app.project?.name || '-'}</td>
                <td>{Array.isArray(app.skills) ? app.skills.join(', ') : String(app.skills || '')}</td>
                <td>{formatDate(app.createdAt)}</td>
                <td>
                  <span className={`admin-status-badge ${app.status === 'pending' ? 'pending' : app.status === 'approved' ? 'active' : 'rejected'}`}>
                    {app.status === 'pending' ? '待审核' : app.status === 'approved' ? '已通过' : '已拒绝'}
                  </span>
                </td>
                <td>
                  <div className="admin-table-actions">
                    {app.status === 'pending' && (
                      <>
                        <button className="admin-action-btn approve" onClick={() => handleApplicationDecision(app.id, 'approved')}>通过</button>
                        <button className="admin-action-btn reject" onClick={() => handleApplicationDecision(app.id, 'rejected')}>拒绝</button>
                      </>
                    )}
                  </div>
                </td>
              </tr>
            ))}
            {applications.length === 0 && (
              <tr><td colSpan={6} className="empty-cell">暂无申请</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );

  const renderSubmissions = () => (
    <div className="admin-table-section">
      <div className="admin-table-header">
        <h3>稿件审核（翻译 → 校对 → 嵌字 → 监修 → 管理员终审）</h3>
      </div>
      <div className="admin-table-container">
        <table className="admin-table">
          <thead>
            <tr>
              <th>提交人</th>
              <th>项目</th>
              <th>类型</th>
              <th>章节</th>
              <th>阶段</th>
              <th>文件</th>
              <th>流程</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            {submissions.map((sub) => (
              <React.Fragment key={sub.id}>
                <tr>
                  <td>{sub.user?.username || '-'}</td>
                  <td>{sub.project?.name || '-'}</td>
                  <td>{SUBMISSION_TYPE_LABEL[sub.type] || sub.type}</td>
                  <td>第{sub.chapter}话</td>
                  <td>
                    <span className={`wf-stage wf-${sub.status}`}>{SUBMISSION_STAGE_LABEL[sub.status] || sub.status}</span>
                  </td>
                  <td>
                    {(sub.files || []).length > 0
                      ? sub.files.map((f, i) => (
                          <a key={i} href={f} target="_blank" rel="noopener noreferrer" style={{ marginRight: 6, color: '#1976d2', fontSize: '0.85rem' }}>
                            文件{i + 1}
                          </a>
                        ))
                      : '-'}
                  </td>
                  <td>
                    <button
                      className="admin-action-btn edit"
                      onClick={() => setExpandedSub(expandedSub === sub.id ? null : sub.id)}
                    >
                      {expandedSub === sub.id ? '收起' : '流程'}
                    </button>
                  </td>
                  <td>
                    <div className="admin-table-actions">
                      {sub.status !== 'approved' && sub.status !== 'rejected' && (
                        <>
                          <button className="admin-action-btn approve" onClick={() => handleSubmissionDecision(sub.id, true)}>通过</button>
                          <button className="admin-action-btn reject" onClick={() => handleSubmissionDecision(sub.id, false)}>驳回</button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
                {expandedSub === sub.id && (
                  <tr>
                    <td colSpan={8} className="empty-cell" style={{ background: '#fafafa', textAlign: 'left' }}>
                      <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', padding: '0.5rem 0' }}>
                        {(sub.stageHistory || []).map((h, i) => (
                          <div key={i} style={{ fontSize: '0.8rem', background: '#fff', border: '1px solid #eee', borderRadius: 6, padding: '6px 10px' }}>
                            <strong>{SUBMISSION_STAGE_LABEL[h.stage] || h.stage}</strong> · {h.action} · {h.actorName || ''}
                            {h.feedback ? ` · 反馈: ${h.feedback}` : ''}
                            <div style={{ color: '#999' }}>{new Date(h.at).toLocaleString()}</div>
                          </div>
                        ))}
                      </div>
                    </td>
                  </tr>
                )}
              </React.Fragment>
            ))}
            {submissions.length === 0 && (
              <tr><td colSpan={8} className="empty-cell">暂无稿件</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );

  const handleSaveSettings = async () => {
    setSettingsSaving(true);
    try {
      const updated = await updateSettings({
        siteName: settings.siteName,
        siteDescription: settings.siteDescription,
        joinQrImageUrl: settings.joinQrImageUrl,
      });
      setSettings(updated);
      toast.success('设置已保存');
    } catch {
      toast.error('保存失败');
    } finally {
      setSettingsSaving(false);
    }
  };

  const handleQrUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setQrUploading(true);
    try {
      const uploaded = await uploadImage(file);
      setSettings((prev) => ({ ...prev, joinQrImageUrl: uploaded.url }));
      toast.success('二维码图片已上传，点击保存生效');
    } catch {
      toast.error('图片上传失败');
    } finally {
      setQrUploading(false);
      e.target.value = '';
    }
  };

  const renderSettings = () => (
    <div className="admin-settings">
      <div className="admin-settings-section">
        <h3>基本设置</h3>
        <div className="admin-settings-form">
          <div className="admin-form-group">
            <label>网站名称</label>
            <input
              type="text"
              value={settings.siteName}
              onChange={(e) => setSettings((prev) => ({ ...prev, siteName: e.target.value }))}
            />
          </div>
          <div className="admin-form-group">
            <label>网站描述</label>
            <textarea
              value={settings.siteDescription}
              onChange={(e) => setSettings((prev) => ({ ...prev, siteDescription: e.target.value }))}
              rows={3}
            />
          </div>
          <div className="admin-form-group">
            <label>加入交流群二维码</label>
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flexWrap: 'wrap' }}>
              {settings.joinQrImageUrl && (
                <img
                  src={settings.joinQrImageUrl}
                  alt="加入二维码预览"
                  style={{ width: 120, height: 120, objectFit: 'contain', border: '1px solid #eee', borderRadius: 8, background: '#fff', padding: 4 }}
                />
              )}
              <div>
                <input type="file" accept="image/*" onChange={handleQrUpload} disabled={qrUploading} />
                <div style={{ fontSize: '0.8rem', color: '#999', marginTop: 4 }}>
                  {qrUploading ? '上传中...' : '上传二维码图片（jpg/png/gif/webp，≤10MB）'}
                </div>
              </div>
            </div>
            <div style={{ marginTop: 8 }}>
              <label style={{ fontSize: '0.85rem', color: '#888' }}>或直接填写图片 URL：</label>
              <input
                type="text"
                value={settings.joinQrImageUrl}
                onChange={(e) => setSettings((prev) => ({ ...prev, joinQrImageUrl: e.target.value }))}
                style={{ marginTop: 4 }}
              />
            </div>
          </div>
          <button className="admin-btn admin-btn-primary" onClick={handleSaveSettings} disabled={settingsSaving}>
            {settingsSaving ? '保存中...' : '保存设置'}
          </button>
        </div>
      </div>
    </div>
  );

  const renderInviteCodes = () => (
    <div className="admin-content">
      <h2>邀请码管理</h2>
      <InviteCodeGenerator />
    </div>
  );

  const renderCarousel = () => (
    <div className="admin-content">
      <CarouselManager />
    </div>
  );

  const renderContent = () => {
    switch (activeMenu) {
      case 'overview': return renderOverview();
      case 'mangas': return renderMangas();
      case 'users': return renderUsers();
      case 'carousel': return renderCarousel();
      case 'invite-codes': return renderInviteCodes();
      case 'applications': return renderApplications();
      case 'submissions': return renderSubmissions();
      case 'settings': return renderSettings();
      default: return renderOverview();
    }
  };

  return (
    <div className="admin-layout">
      <aside className={`admin-sidebar ${sidebarCollapsed ? 'collapsed' : ''}`}>
        <div className="admin-sidebar-header">
          <h2>{sidebarCollapsed ? '萝卜' : '萝卜子汉化组'}</h2>
          <button
            className="admin-sidebar-toggle"
            onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
          >
            {sidebarCollapsed ? '→' : '←'}
          </button>
        </div>
        <nav className="admin-sidebar-nav">
          {menuItems.map(item => (
            <button
              key={item.id}
              className={`admin-nav-item ${activeMenu === item.id ? 'active' : ''}`}
              onClick={() => setActiveMenu(item.id)}
            >
              <span className="admin-nav-icon">{item.icon}</span>
              {!sidebarCollapsed && <span className="admin-nav-label">{item.label}</span>}
            </button>
          ))}
        </nav>
      </aside>

      <main className="admin-main">
        <header className="admin-header">
          <div className="admin-header-left">
            <h1>管理员后台</h1>
          </div>
          <div className="admin-header-right">
            <span className="admin-user-info">
              欢迎, <strong>{user?.username}</strong>
            </span>
            <button className="admin-btn admin-btn-secondary" onClick={() => navigate('/')}>
              返回首页
            </button>
            <button className="admin-btn admin-btn-danger" onClick={handleLogout}>
              退出登录
            </button>
          </div>
        </header>

        <div className="admin-content">
          {renderContent()}
        </div>
      </main>

      <AddMangaModal
        isOpen={addMangaOpen}
        onClose={() => setAddMangaOpen(false)}
        projects={projects}
        onSuccess={loadAll}
      />

      <EditMangaModal
        isOpen={!!editManga}
        manga={editManga}
        onClose={() => setEditManga(null)}
        onSuccess={loadAll}
      />
    </div>
  );
};

export default AdminDashboard;
