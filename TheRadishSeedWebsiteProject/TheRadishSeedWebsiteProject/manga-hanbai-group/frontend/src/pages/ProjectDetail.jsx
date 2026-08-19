import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getProjectById } from '../api/project';
import { createApplication } from '../api/application';
import { createSubmission } from '../api/submission';
import { uploadFiles } from '../api/upload';
import { useAuth } from '../contexts/AuthContext';
import { toast } from '../services/toast';
import useSocket from '../hooks/useSocket';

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
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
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
      navigate('/login');
      return;
    }

    fetchProject();
    joinProject(id);
    getHistory(id);

    return () => {
      leaveProject(id);
    };
  }, [id, navigate, joinProject, leaveProject, getHistory, isAuthenticated, fetchProject]);

  const handleApplicationSubmit = async (e) => {
    e.preventDefault();
    try {
      await createApplication({
        projectId: id,
        skills: skills.split(',').map(s => s.trim()),
        experience,
      });
      setShowApplicationForm(false);
      alert('申请提交成功！');
      fetchProject();
    } catch (error) {
      console.error('Failed to submit application:', error);
      alert('申请提交失败，请重试。');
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
      toast.success('稿件提交成功');
      fetchProject();
    } catch (error) {
      console.error('Failed to submit submission:', error);
      toast.error(error.response?.data?.message || '稿件提交失败，请重试');
    } finally {
      setUploading(false);
    }
  };

  if (loading) {
    return <div>加载中...</div>;
  }

  if (!project) {
    return <div>项目不存在</div>;
  }

  return (
    <div className="container mt-6">
      <button onClick={() => navigate('/dashboard')} className="btn btn-secondary mb-4">
        返回首页
      </button>

      <h1>{project.name}</h1>
      <p className="mb-4">{project.description}</p>

      <div className="mb-6">
        <h2>漫画列表</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '1rem' }}>
          {project.mangas.map((manga) => (
            <div key={manga.id} className="card">
              <h3 style={{ fontSize: '1rem' }}>{manga.title}</h3>
              <p style={{ fontSize: '0.8rem', color: '#666' }}>
                章节: {manga.chapters} | 状态: {manga.status}
              </p>
            </div>
          ))}
        </div>
      </div>

      <div className="mb-6">
        <div style={{ display: 'flex', gap: '1rem', marginBottom: '1rem' }}>
          <button
            onClick={() => setShowApplicationForm(true)}
            className="btn btn-primary"
          >
            申请加入项目
          </button>
          <button
            onClick={() => setShowSubmissionForm(true)}
            className="btn btn-primary"
          >
            提交稿件
          </button>
        </div>

        {showApplicationForm && (
          <div className="card">
            <h3 className="mb-4">申请加入项目</h3>
            <form onSubmit={handleApplicationSubmit}>
              <div className="form-group">
                <label htmlFor="skills">技能 (用逗号分隔)</label>
                <input
                  type="text"
                  id="skills"
                  value={skills}
                  onChange={(e) => setSkills(e.target.value)}
                  required
                />
              </div>
              <div className="form-group">
                <label htmlFor="experience">经验描述</label>
                <textarea
                  id="experience"
                  value={experience}
                  onChange={(e) => setExperience(e.target.value)}
                  rows={4}
                  required
                />
              </div>
              <div style={{ display: 'flex', gap: '1rem' }}>
                <button type="submit" className="btn btn-primary">
                  提交申请
                </button>
                <button
                  type="button"
                  onClick={() => setShowApplicationForm(false)}
                  className="btn btn-secondary"
                >
                  取消
                </button>
              </div>
            </form>
          </div>
        )}

        {showSubmissionForm && (
          <div className="card">
            <h3 className="mb-4">提交稿件</h3>
            <form onSubmit={handleSubmissionSubmit}>
              <div className="form-group">
                <label htmlFor="submissionType">类型</label>
                <select
                  id="submissionType"
                  value={submissionType}
                  onChange={(e) => setSubmissionType(e.target.value)}
                  required
                >
                  <option value="translation">翻译</option>
                  <option value="proofreading">校对</option>
                  <option value="typesetting">排版</option>
                  <option value="cleaning">修图</option>
                </select>
              </div>
              <div className="form-group">
                <label htmlFor="chapter">章节</label>
                <input
                  type="number"
                  id="chapter"
                  value={chapter}
                  onChange={(e) => setChapter(parseInt(e.target.value))}
                  min="1"
                  required
                />
              </div>
              <div className="form-group">
                <label htmlFor="files">文件（最多5个，单个≤10MB）</label>
                <input
                  type="file"
                  id="files"
                  multiple
                  accept=".jpg,.jpeg,.png,.gif,.webp,.pdf,.zip"
                  onChange={(e) => setSelectedFiles(Array.from(e.target.files || []))}
                  required
                />
                {selectedFiles.length > 0 && (
                  <div style={{ fontSize: '0.8rem', color: '#666', marginTop: '4px' }}>
                    已选择 {selectedFiles.length} 个文件
                  </div>
                )}
              </div>
              <div style={{ display: 'flex', gap: '1rem' }}>
                <button type="submit" className="btn btn-primary" disabled={uploading}>
                  {uploading ? '上传中...' : '提交稿件'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowSubmissionForm(false)}
                  className="btn btn-secondary"
                >
                  取消
                </button>
              </div>
            </form>
          </div>
        )}
      </div>

      <div>
        <h2>项目动态</h2>
        <div className="card" style={{ maxHeight: '300px', overflowY: 'auto', marginBottom: '1rem' }}>
          {messages.map((message, index) => (
            <div key={message.id || index} style={{ padding: '0.5rem 0', borderBottom: '1px solid #eee' }}>
              <strong>{message.user?.username || message.user?.name || message.userId || '未知用户'}</strong>: {message.message}
            </div>
          ))}
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            const input = e.target.message;
            if (input.value.trim()) {
              sendMessage(id, input.value.trim());
              input.value = '';
            }
          }}
        >
          <div style={{ display: 'flex', gap: '1rem' }}>
            <input
              type="text"
              name="message"
              placeholder="发送消息..."
              style={{ flex: 1, padding: '0.75rem', border: '1px solid #ddd', borderRadius: '4px' }}
            />
            <button type="submit" className="btn btn-primary">
              发送
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ProjectDetail;
