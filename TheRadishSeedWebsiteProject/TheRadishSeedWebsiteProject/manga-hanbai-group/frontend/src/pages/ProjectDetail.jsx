import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getProjectById } from '../api/project';
import { createApplication } from '../api/application';
import { createSubmission, getSubmissions, reviewSubmission, resubmitSubmission, SUBMISSION_STAGE_LABEL, SUBMISSION_STAGE_ACTOR } from '../api/submission';
import { uploadFiles } from '../api/upload';
import { useAuth } from '../contexts/AuthContext';
import { toast } from '../services/toast';
import useSocket from '../hooks/useSocket';
import Navbar from '../components/Navbar.tsx';

const TYPE_LABEL = {
  translation: '翻译',
  proofreading: '校对',
  typesetting: '排版',
  cleaning: '修图',
};

const ProjectDetail = () => {
  const { id } = useParams();
  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showApplicationForm, setShowApplicationForm] = useState(false);
  const [showSubmissionForm, setShowSubmissionForm] = useState(false);
  const [skills, setSkills] = useState('');
  const [experience, setExperience] = useState('');
  const [submissionType, setSubmissionType] = useState('translation');
  const [chapter, setChapter] = useState(1);
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [submissions, setSubmissions] = useState([]);
  const [expandedId, setExpandedId] = useState(null);
  const [resubmitTarget, setResubmitTarget] = useState(null);
  const [resubmitFiles, setResubmitFiles] = useState([]);
  const [resubmitting, setResubmitting] = useState(false);
  const [resubmitType, setResubmitType] = useState('translation');
  const [resubmitChapter, setResubmitChapter] = useState(1);
  const navigate = useNavigate();
  const { isAuthenticated, user } = useAuth();
  const { joinProject, leaveProject, sendMessage, getHistory, messages } = useSocket();

  const fetchProject = useCallback(async () => {
    try {
      const data = await getProjectById(id);
      setProject(data);
    } catch (error) {
      console.error('Failed to fetch project:', error);
      navigate('/dashboard');
    } finally {
      setLoading(false);
    }
  }, [id, navigate]);

  useEffect(() => {
    if (!isAuthenticated) {
      setTimeout(() => window.dispatchEvent(new Event('openLoginModal')), 120);
      navigate('/');
      return;
    }

    fetchProject();
    loadSubmissions();
    joinProject(id);
    getHistory(id);

    return () => {
      leaveProject(id);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, navigate, isAuthenticated, fetchProject]);

  const loadSubmissions = useCallback(async () => {
    try {
      const res = await getSubmissions(1, 100, undefined, id);
      setSubmissions(res.data || []);
    } catch {
      // 忽略
    }
  }, [id]);

  // 判断当前用户能否操作该稿件的当前阶段
  const canActOnSubmission = (sub) => {
    if (!user) return false;
    if (user.role === 'admin') return true;
    const required = SUBMISSION_STAGE_ACTOR[sub.status];
    if (!required) return false;
    const member = (project?.members || []).find((m) => m.user?.id === user.id);
    return !!(member && member.position && member.position.includes(required));
  };

  // 五级流水线审核：通过 → 下一阶段；驳回 → 结束流程
  const handleReview = async (sub, approve) => {
    let feedback = '';
    if (!approve) {
      feedback = window.prompt('请输入驳回反馈（可留空）') || '';
    }
    try {
      await reviewSubmission(sub.id, { approve, feedback });
      toast.success(approve ? '已通过，稿件进入下一阶段' : '已驳回');
      loadSubmissions();
    } catch (error) {
      toast.error(error.response?.data?.message || '操作失败');
    }
  };

  // 是否可以重提：仅提交人本人（或管理员）可重提被驳回的稿件
  const canResubmit = (sub) => {
    if (!user) return false;
    if (sub.status !== 'rejected') return false;
    return sub.userId === user.id || user.role === 'admin';
  };

  // 稿件重提：可修改类型/章节/重新上传文件（不选则保留原文件），流程从「待校对」重新开始
  const handleResubmit = async () => {
    if (!resubmitTarget) return;
    setResubmitting(true);
    try {
      const payload = {
        type: resubmitType,
        chapter: Number(resubmitChapter) || 1,
      };
      if (resubmitFiles.length > 0) {
        const uploaded = await uploadFiles(resubmitFiles);
        payload.files = uploaded.map((f) => f.url);
      }
      await resubmitSubmission(resubmitTarget.id, payload);
      toast.success('已重新提交，流程从「待校对」重新开始');
      setResubmitTarget(null);
      setResubmitFiles([]);
      loadSubmissions();
    } catch (error) {
      toast.error(error.response?.data?.message || '重提失败，请重试');
    } finally {
      setResubmitting(false);
    }
  };

  const handleApplicationSubmit = async (e) => {
    e.preventDefault();
    try {
      await createApplication({
        projectId: id,
        skills: skills.split(',').map((s) => s.trim()).filter(Boolean),
        experience,
      });
      setShowApplicationForm(false);
      setSkills('');
      setExperience('');
      toast.success('申请提交成功！');
    } catch (error) {
      console.error('Failed to submit application:', error);
      toast.error(error.response?.data?.message || '申请提交失败，请重试');
    }
  };

  const handleSubmissionSubmit = async (e) => {
    e.preventDefault();
    if (selectedFiles.length === 0) {
      toast.error('请先选择要上传的文件');
      return;
    }
    setUploading(true);
    try {
      const uploaded = await uploadFiles(selectedFiles);
      await createSubmission({
        projectId: id,
        type: submissionType,
        chapter,
        files: uploaded.map((f) => f.url),
      });
      setShowSubmissionForm(false);
      setSelectedFiles([]);
      toast.success('稿件提交成功，已进入「待校对」');
      loadSubmissions();
    } catch (error) {
      console.error('Failed to submit submission:', error);
      toast.error(error.response?.data?.message || '稿件提交失败，请重试');
    } finally {
      setUploading(false);
    }
  };

  const thStyle = { padding: '8px 12px', borderBottom: '1px solid #e5e7eb', fontSize: '0.85rem', color: '#666' };
  const tdStyle = { padding: '8px 12px', borderBottom: '1px solid #f3f4f6' };
  const btnGhost = { padding: '4px 10px', border: '1px solid #ccc', borderRadius: 4, background: '#fff', cursor: 'pointer', fontSize: '0.85rem' };
  const btnGreen = { padding: '4px 10px', border: 'none', borderRadius: 4, background: '#10b981', color: '#fff', cursor: 'pointer', fontSize: '0.85rem' };
  const btnRed = { padding: '4px 10px', border: 'none', borderRadius: 4, background: '#ef4444', color: '#fff', cursor: 'pointer', fontSize: '0.85rem' };

  if (loading) {
    return (
      <div className="dash-page">
        <Navbar />
        <div className="dash-loading"><div className="loading-spinner"></div><p>加载中...</p></div>
      </div>
    );
  }

  if (!project) {
    return (
      <div className="dash-page">
        <Navbar />
        <div className="dash-empty"><p>项目不存在</p></div>
      </div>
    );
  }

  return (
    <div className="dash-page">
      <Navbar />
      <div className="container pd-page">
        {/* 顶部：返回 + 项目标题 */}
        <div className="pd-header">
          <button onClick={() => navigate('/dashboard')} className="dash-btn dash-btn-ghost pd-back">
            ← 返回工作台
          </button>
          <div className="pd-title-row">
            <h1 className="dash-title">{project.name}</h1>
            <span className={`dash-proj-status ${project.status === 'completed' ? 'done' : 'active'}`}>
              {project.status === 'completed' ? '已完结' : '进行中'}
            </span>
          </div>
          <p className="pd-desc">{project.description || '暂无描述'}</p>
        </div>

        {/* 漫画列表 */}
        <div className="pd-section">
          <h2 className="dash-section-title">漫画列表（{project.mangas?.length || 0} 部）</h2>
          {project.mangas && project.mangas.length > 0 ? (
            <div className="pd-manga-grid">
              {project.mangas.map((manga) => (
                <div key={manga.id} className="pd-manga-card" onClick={() => navigate(`/manga/${manga.id}`)}>
                  <div className="pd-manga-cover">
                    <img
                      src={manga.coverImage || `https://picsum.photos/seed/manga${manga.id}/300/400`}
                      alt={manga.title}
                      loading="lazy"
                    />
                    <span className={`manga-status-badge ${manga.status === 'completed' ? 'status-completed' : 'status-in-progress'}`}>
                      {manga.status === 'completed' ? '已完结' : '连载中'}
                    </span>
                  </div>
                  <div className="pd-manga-title">{manga.title}</div>
                  <div className="pd-manga-meta">共 {manga.chapters || 0} 话</div>
                </div>
              ))}
            </div>
          ) : (
            <div className="pd-empty">该项目暂无漫画</div>
          )}
        </div>

        {/* 操作区 */}
        <div className="pd-actions">
          <button onClick={() => setShowApplicationForm(true)} className="dash-btn dash-btn-primary">
            申请加入项目
          </button>
          <button onClick={() => setShowSubmissionForm(true)} className="dash-btn dash-btn-dark">
            提交稿件
          </button>
        </div>

        {showApplicationForm && (
          <div className="card pd-form-card">
            <h3 className="pd-form-title">申请加入项目</h3>
            <form onSubmit={handleApplicationSubmit}>
              <div className="pd-field">
                <label htmlFor="skills">技能（用逗号分隔）</label>
                <input id="skills" type="text" value={skills} onChange={(e) => setSkills(e.target.value)} placeholder="如：日语N1, 校对, 修图" required />
              </div>
              <div className="pd-field">
                <label htmlFor="experience">经验描述</label>
                <textarea id="experience" value={experience} onChange={(e) => setExperience(e.target.value)} rows={3} required />
              </div>
              <div className="pd-form-actions">
                <button type="submit" className="dash-btn dash-btn-primary">提交申请</button>
                <button type="button" className="dash-btn dash-btn-ghost" onClick={() => setShowApplicationForm(false)}>取消</button>
              </div>
            </form>
          </div>
        )}

        {showSubmissionForm && (
          <div className="card pd-form-card">
            <h3 className="pd-form-title">提交稿件</h3>
            <form onSubmit={handleSubmissionSubmit}>
              <div className="pd-form-grid">
                <div className="pd-field">
                  <label htmlFor="submissionType">类型</label>
                  <select id="submissionType" value={submissionType} onChange={(e) => setSubmissionType(e.target.value)} required>
                    {Object.entries(TYPE_LABEL).map(([k, v]) => (
                      <option key={k} value={k}>{v}</option>
                    ))}
                  </select>
                </div>
                <div className="pd-field">
                  <label htmlFor="chapter">章节（支持小数，如 3.1）</label>
                  <input type="number" id="chapter" value={chapter} onChange={(e) => setChapter(parseFloat(e.target.value) || 0)} min="0.1" step="0.1" required />
                </div>
              </div>
              <div className="pd-field">
                <label htmlFor="files">文件（最多5个，单个≤10MB）</label>
                <input type="file" id="files" multiple accept=".jpg,.jpeg,.png,.gif,.webp,.pdf,.zip" onChange={(e) => setSelectedFiles(Array.from(e.target.files || []))} required />
                {selectedFiles.length > 0 && (
                  <div className="pd-file-note">已选择 {selectedFiles.length} 个文件</div>
                )}
              </div>
              <div className="pd-form-actions">
                <button type="submit" className="dash-btn dash-btn-primary" disabled={uploading}>
                  {uploading ? '上传中...' : '提交稿件'}
                </button>
                <button type="button" className="dash-btn dash-btn-ghost" onClick={() => setShowSubmissionForm(false)}>取消</button>
              </div>
            </form>
          </div>
        )}

        {/* 稿件流程（五级流水线） */}
        <div className="pd-section">
          <h2 className="dash-section-title">稿件流程</h2>
          <p className="pd-flow-tip">翻译提交 → 校对审核 → 嵌字处理 → 监修审核 → 管理员终审通过</p>

          {resubmitTarget && (
            <div className="card pd-form-card">
              <h3 className="pd-form-title">重新提交「第{resubmitTarget.chapter}话」</h3>
              <p className="pd-flow-tip">被驳回的稿件可修改后重新提交，流程将从「待校对」重新开始，历史记录保留。</p>
              <div className="pd-form-grid">
                <div className="pd-field">
                  <label htmlFor="resubmit-type">类型</label>
                  <select id="resubmit-type" value={resubmitType} onChange={(e) => setResubmitType(e.target.value)}>
                    {Object.entries(TYPE_LABEL).map(([k, v]) => (
                      <option key={k} value={k}>{v}</option>
                    ))}
                  </select>
                </div>
                <div className="pd-field">
                  <label htmlFor="resubmit-chapter">章节</label>
                  <input type="number" id="resubmit-chapter" min="0.1" step="0.1" value={resubmitChapter} onChange={(e) => setResubmitChapter(parseFloat(e.target.value) || 0.1)} />
                </div>
              </div>
              <div className="pd-field">
                <label htmlFor="resubmit-files">重新上传文件（可选，不选则保留原文件）</label>
                <input type="file" id="resubmit-files" multiple accept=".jpg,.jpeg,.png,.gif,.webp,.pdf,.zip" onChange={(e) => setResubmitFiles(Array.from(e.target.files || []))} />
                {resubmitFiles.length > 0 && <div className="pd-file-note">已选择 {resubmitFiles.length} 个文件</div>}
              </div>
              <div className="pd-form-actions">
                <button className="dash-btn dash-btn-primary" disabled={resubmitting} onClick={handleResubmit}>
                  {resubmitting ? '提交中...' : '确认重新提交'}
                </button>
                <button className="dash-btn dash-btn-ghost" onClick={() => { setResubmitTarget(null); setResubmitFiles([]); }}>取消</button>
              </div>
            </div>
          )}

          {submissions.length === 0 ? (
            <div className="pd-empty">暂无稿件</div>
          ) : (
            <div className="card pd-table-card">
              <table className="pd-table">
                <thead>
                  <tr>
                    <th style={thStyle}>章节</th>
                    <th style={thStyle}>类型</th>
                    <th style={thStyle}>提交人</th>
                    <th style={thStyle}>阶段</th>
                    <th style={thStyle}>文件</th>
                    <th style={thStyle}>操作</th>
                  </tr>
                </thead>
                <tbody>
                  {submissions.map((sub) => (
                    <React.Fragment key={sub.id}>
                      <tr>
                        <td style={tdStyle}>第{sub.chapter}话</td>
                        <td style={tdStyle}>{TYPE_LABEL[sub.type] || sub.type}</td>
                        <td style={tdStyle}>{sub.user?.username || '-'}</td>
                        <td style={tdStyle}>
                          <span className={`wf-stage wf-${sub.status}`}>{SUBMISSION_STAGE_LABEL[sub.status] || sub.status}</span>
                        </td>
                        <td style={tdStyle}>
                          {(sub.files || []).length > 0
                            ? sub.files.map((f, i) => (
                                <a key={i} href={f} target="_blank" rel="noopener noreferrer" style={{ marginRight: 8, fontSize: '0.85rem', color: '#1976d2' }}>
                                  文件{i + 1}
                                </a>
                              ))
                            : '无'}
                        </td>
                        <td style={tdStyle}>
                          <button style={btnGhost} onClick={() => setExpandedId(expandedId === sub.id ? null : sub.id)}>
                            {expandedId === sub.id ? '收起流程' : '查看流程'}
                          </button>
                          {canActOnSubmission(sub) && (
                            <>
                              <button style={{ ...btnGreen, marginLeft: 6 }} onClick={() => handleReview(sub, true)}>通过</button>
                              <button style={{ ...btnRed, marginLeft: 6 }} onClick={() => handleReview(sub, false)}>驳回</button>
                            </>
                          )}
                          {canResubmit(sub) && (
                            <button
                              style={{ ...btnGhost, marginLeft: 6, color: '#b45309', borderColor: '#f59e0b' }}
                              onClick={() => { setResubmitTarget(sub); setResubmitType(sub.type || 'translation'); setResubmitChapter(sub.chapter || 1); setExpandedId(null); }}
                            >
                              重新提交
                            </button>
                          )}
                        </td>
                      </tr>
                      {expandedId === sub.id && (
                        <tr>
                          <td colSpan={6} style={{ ...tdStyle, background: '#fafafa' }}>
                            <div className="pd-history">
                              {(sub.stageHistory || []).map((h, i) => (
                                <div key={i} className="pd-history-item">
                                  <strong>{SUBMISSION_STAGE_LABEL[h.stage] || h.stage}</strong> · {h.action} · {h.actorName || ''}
                                  {h.feedback ? ` · 反馈: ${h.feedback}` : ''}
                                  <div className="pd-history-time">{new Date(h.at).toLocaleString()}</div>
                                </div>
                              ))}
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* 项目动态（聊天） */}
        <div className="pd-section">
          <h2 className="dash-section-title">项目动态</h2>
          <div className="card pd-chat">
            {messages.length === 0 ? (
              <div className="pd-empty">暂无消息，来发第一条吧～</div>
            ) : (
              messages.map((message, index) => (
                <div key={message.id || index} className="pd-msg">
                  <strong>{message.user?.username || message.user?.name || message.userId || '未知用户'}</strong>
                  <span>{message.message}</span>
                </div>
              ))
            )}
          </div>
          <form
            className="pd-chat-form"
            onSubmit={(e) => {
              e.preventDefault();
              const input = e.target.message;
              if (input.value.trim()) {
                sendMessage(id, input.value.trim());
                input.value = '';
              }
            }}
          >
            <input type="text" name="message" placeholder="发送消息..." />
            <button type="submit" className="dash-btn dash-btn-primary">发送</button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default ProjectDetail;
