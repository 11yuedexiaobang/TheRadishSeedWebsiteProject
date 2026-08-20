import React, { useEffect, useState } from 'react';
import Modal from './Modal';
import { createManga } from '../api/manga';
import { Project, createProject } from '../api/project';
import { useAuth } from '../contexts/AuthContext';
import { toast } from '../services/toast';

interface AddMangaModalProps {
  isOpen: boolean;
  onClose: () => void;
  projects: Project[];
  onSuccess: () => void;
}

const STATUS_OPTIONS = [
  { value: 'ongoing', label: '连载中' },
  { value: 'completed', label: '已完结' },
  { value: 'hiatus', label: '暂停' },
];

const GENRE_OPTIONS = ['热血', '恋爱', '悬疑', '科幻', '奇幻', '日常', '恐怖', '搞笑', '冒险', '校园', '其他'];

interface MangaForm {
  title: string;
  originalTitle: string;
  author: string;
  artist: string;
  genre: string;
  status: string;
  projectName: string;
  volume: number;
  chapters: number;
  synopsis: string;
}

const emptyForm = (): MangaForm => ({
  title: '',
  originalTitle: '',
  author: '',
  artist: '',
  genre: GENRE_OPTIONS[0],
  status: 'ongoing',
  projectName: '',
  volume: 0,
  chapters: 0,
  synopsis: '',
});

const AddMangaModal: React.FC<AddMangaModalProps> = ({ isOpen, onClose, projects, onSuccess }) => {
  const { user } = useAuth();
  const [form, setForm] = useState<MangaForm>(() => emptyForm());
  const [errors, setErrors] = useState<Partial<Record<keyof MangaForm, string>>>({});
  const [submitting, setSubmitting] = useState(false);

  // 每次打开重置表单
  useEffect(() => {
    if (isOpen) {
      setForm(emptyForm());
      setErrors({});
      setSubmitting(false);
    }
  }, [isOpen]);

  const setField = <K extends keyof MangaForm>(key: K, value: MangaForm[K]) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: undefined }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Partial<Record<keyof MangaForm, string>> = {};
    if (!form.title.trim()) errs.title = '请输入漫画标题';
    if (!form.genre.trim()) errs.genre = '请选择漫画类型';
    if (!form.projectName.trim()) errs.projectName = '请输入汉化组名称';
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }

    setSubmitting(true);
    try {
      // 解析汉化组：优先匹配已有项目，不存在则自动创建
      const groupName = form.projectName.trim();
      let projectId = projects.find((p) => p.name === groupName)?.id;
      if (!projectId) {
        if (!user?.id) throw new Error('未登录，无法创建汉化组');
        const created = await createProject({ name: groupName, managerId: user.id });
        projectId = created.id;
      }

      await createManga({
        title: form.title.trim(),
        originalTitle: form.originalTitle.trim() || undefined,
        author: form.author.trim() || undefined,
        artist: form.artist.trim() || undefined,
        genre: form.genre.trim(),
        status: form.status,
        projectId,
        volume: Number(form.volume) || 0,
        chapters: Number(form.chapters) || 0,
        synopsis: form.synopsis.trim() || undefined,
      });
      toast.success('漫画已创建');
      onSuccess();
      onClose();
    } catch (error: any) {
      const msg = error.response?.data?.message || '创建失败，请重试';
      toast.error(Array.isArray(msg) ? msg.join('，') : msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="添加漫画">
      <form className="add-manga-form" onSubmit={handleSubmit} noValidate>
        <div className="add-manga-grid">
          <div className="add-manga-field">
            <label className="add-manga-label">标题 <span className="required">*</span></label>
            <input
              className={`add-manga-input ${errors.title ? 'error' : ''}`}
              value={form.title}
              onChange={(e) => setField('title', e.target.value)}
              placeholder="漫画标题"
              maxLength={200}
            />
            {errors.title && <span className="add-manga-error">{errors.title}</span>}
          </div>

          <div className="add-manga-field">
            <label className="add-manga-label">原名</label>
            <input
              className="add-manga-input"
              value={form.originalTitle}
              onChange={(e) => setField('originalTitle', e.target.value)}
              placeholder="作品原名（可选）"
              maxLength={200}
            />
          </div>

          <div className="add-manga-field">
            <label className="add-manga-label">作者</label>
            <input
              className="add-manga-input"
              value={form.author}
              onChange={(e) => setField('author', e.target.value)}
              placeholder="作者（可选）"
              maxLength={100}
            />
          </div>

          <div className="add-manga-field">
            <label className="add-manga-label">作画</label>
            <input
              className="add-manga-input"
              value={form.artist}
              onChange={(e) => setField('artist', e.target.value)}
              placeholder="作画（可选）"
              maxLength={100}
            />
          </div>

          <div className="add-manga-field">
            <label className="add-manga-label">类型 <span className="required">*</span></label>
            <select
              className={`add-manga-input ${errors.genre ? 'error' : ''}`}
              value={form.genre}
              onChange={(e) => setField('genre', e.target.value)}
            >
              {GENRE_OPTIONS.map((g) => (
                <option key={g} value={g}>{g}</option>
              ))}
            </select>
            {errors.genre && <span className="add-manga-error">{errors.genre}</span>}
          </div>

          <div className="add-manga-field">
            <label className="add-manga-label">状态</label>
            <select
              className="add-manga-input"
              value={form.status}
              onChange={(e) => setField('status', e.target.value)}
            >
              {STATUS_OPTIONS.map((s) => (
                <option key={s.value} value={s.value}>{s.label}</option>
              ))}
            </select>
          </div>

          <div className="add-manga-field add-manga-field-full">
            <label className="add-manga-label">汉化组 <span className="required">*</span></label>
            <input
              className={`add-manga-input ${errors.projectName ? 'error' : ''}`}
              value={form.projectName}
              onChange={(e) => setField('projectName', e.target.value)}
              placeholder="输入汉化组名称（不存在将自动创建）"
              maxLength={100}
              list="project-name-options"
            />
            <datalist id="project-name-options">
              {projects.map((p) => (
                <option key={p.id} value={p.name} />
              ))}
            </datalist>
            {errors.projectName && <span className="add-manga-error">{errors.projectName}</span>}
          </div>

          <div className="add-manga-field">
            <label className="add-manga-label">卷数</label>
            <input
              className="add-manga-input"
              type="number"
              min={0}
              value={form.volume}
              onChange={(e) => setField('volume', Number(e.target.value))}
            />
          </div>

          <div className="add-manga-field">
            <label className="add-manga-label">话数</label>
            <input
              className="add-manga-input"
              type="number"
              min={0}
              value={form.chapters}
              onChange={(e) => setField('chapters', Number(e.target.value))}
            />
          </div>

          <div className="add-manga-field add-manga-field-full">
            <label className="add-manga-label">简介</label>
            <textarea
              className="add-manga-input add-manga-textarea"
              value={form.synopsis}
              onChange={(e) => setField('synopsis', e.target.value)}
              placeholder="漫画简介（可选）"
              rows={4}
              maxLength={2000}
            />
          </div>
        </div>

        <div className="add-manga-actions">
          <button type="button" className="admin-btn admin-btn-secondary" onClick={onClose} disabled={submitting}>
            取消
          </button>
          <button type="submit" className="admin-btn admin-btn-primary" disabled={submitting}>
            {submitting ? '创建中...' : '创建漫画'}
          </button>
        </div>
      </form>
    </Modal>
  );
};

export default AddMangaModal;
