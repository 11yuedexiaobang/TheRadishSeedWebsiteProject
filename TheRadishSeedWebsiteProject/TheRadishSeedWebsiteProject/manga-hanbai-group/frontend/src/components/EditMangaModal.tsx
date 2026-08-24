import React, { useEffect, useState } from 'react';
import Modal from './Modal';
import { updateManga, Manga } from '../api/manga';
import { toast } from '../services/toast';

interface EditMangaModalProps {
  isOpen: boolean;
  onClose: () => void;
  manga: Manga | null;
  onSuccess: () => void;
}

const STATUS_OPTIONS = [
  { value: 'ongoing', label: '连载中' },
  { value: 'completed', label: '已完结' },
  { value: 'hiatus', label: '暂停' },
];

const GENRE_OPTIONS = ['热血', '恋爱', '悬疑', '科幻', '奇幻', '日常', '恐怖', '搞笑', '冒险', '校园', '百合', '其他'];

interface MangaForm {
  title: string;
  originalTitle: string;
  author: string;
  artist: string;
  genre: string;
  status: string;
  volume: number;
  chapters: number;
  synopsis: string;
  coverImage: string;
  magazine: string;
  length: string;
  originalUrl: string;
}

const EditMangaModal: React.FC<EditMangaModalProps> = ({ isOpen, onClose, manga, onSuccess }) => {
  const [form, setForm] = useState<MangaForm | null>(null);
  const [errors, setErrors] = useState<Partial<Record<keyof MangaForm, string>>>({});
  const [submitting, setSubmitting] = useState(false);

  // 打开时用当前漫画数据回填表单
  useEffect(() => {
    if (isOpen && manga) {
      setForm({
        title: manga.title,
        originalTitle: manga.originalTitle || '',
        author: manga.author || '',
        artist: manga.artist || '',
        genre: manga.genre || '',
        status: manga.status || 'ongoing',
        volume: manga.volume || 0,
        chapters: manga.chapters || 0,
        synopsis: manga.synopsis || '',
        coverImage: manga.coverImage || '',
        magazine: manga.magazine || '',
        length: manga.length || '',
        originalUrl: manga.originalUrl || '',
      });
      setErrors({});
      setSubmitting(false);
    }
  }, [isOpen, manga]);

  if (!form || !manga) return null;

  const setField = <K extends keyof MangaForm>(key: K, value: MangaForm[K]) => {
    setForm((prev) => (prev ? { ...prev, [key]: value } : prev));
    setErrors((prev) => ({ ...prev, [key]: undefined }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manga) return;
    const errs: Partial<Record<keyof MangaForm, string>> = {};
    if (!form.title.trim()) errs.title = '请输入漫画标题';
    if (!form.genre.trim()) errs.genre = '请输入漫画类型';
    if (Object.keys(errs).length > 0) {
      setErrors(errs);
      return;
    }

    setSubmitting(true);
    try {
      await updateManga(manga.id, {
        title: form.title.trim(),
        originalTitle: form.originalTitle.trim() || undefined,
        author: form.author.trim() || undefined,
        artist: form.artist.trim() || undefined,
        genre: form.genre.trim(),
        status: form.status,
        volume: Number(form.volume) || 0,
        chapters: Number(form.chapters) || 0,
        synopsis: form.synopsis.trim() || undefined,
        coverImage: form.coverImage.trim() || undefined,
        magazine: form.magazine.trim() || undefined,
        length: form.length.trim() || undefined,
        originalUrl: form.originalUrl.trim() || undefined,
      });
      toast.success('漫画信息已更新');
      onSuccess();
      onClose();
    } catch (error: any) {
      const msg = error.response?.data?.message || '保存失败，请重试';
      toast.error(Array.isArray(msg) ? msg.join('，') : msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={`编辑漫画：${manga.title}`}>
      <form className="add-manga-form" onSubmit={handleSubmit} noValidate>
        <div className="add-manga-grid">
          <div className="add-manga-field">
            <label className="add-manga-label">标题 <span className="required">*</span></label>
            <input
              className={`add-manga-input ${errors.title ? 'error' : ''}`}
              value={form.title}
              onChange={(e) => setField('title', e.target.value)}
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
              maxLength={200}
            />
          </div>

          <div className="add-manga-field">
            <label className="add-manga-label">作者</label>
            <input
              className="add-manga-input"
              value={form.author}
              onChange={(e) => setField('author', e.target.value)}
              maxLength={100}
            />
          </div>

          <div className="add-manga-field">
            <label className="add-manga-label">作画</label>
            <input
              className="add-manga-input"
              value={form.artist}
              onChange={(e) => setField('artist', e.target.value)}
              maxLength={100}
            />
          </div>

          <div className="add-manga-field">
            <label className="add-manga-label">类型 <span className="required">*</span></label>
            <input
              className={`add-manga-input ${errors.genre ? 'error' : ''}`}
              value={form.genre}
              onChange={(e) => setField('genre', e.target.value)}
              placeholder="如：百合,奇幻（可多类型逗号分隔）"
              list="edit-genre-options"
              maxLength={255}
            />
            <datalist id="edit-genre-options">
              {GENRE_OPTIONS.map((g) => (
                <option key={g} value={g} />
              ))}
            </datalist>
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

          <div className="add-manga-field">
            <label className="add-manga-label">封面图片 URL</label>
            <input
              className="add-manga-input"
              value={form.coverImage}
              onChange={(e) => setField('coverImage', e.target.value)}
              placeholder="https://...（可选）"
              maxLength={255}
            />
          </div>

          <div className="add-manga-field">
            <label className="add-manga-label">漫画杂志</label>
            <input
              className="add-manga-input"
              value={form.magazine}
              onChange={(e) => setField('magazine', e.target.value)}
              placeholder="如：コミック百合姫（可选）"
              maxLength={100}
            />
          </div>

          <div className="add-manga-field">
            <label className="add-manga-label">长篇短篇</label>
            <input
              className="add-manga-input"
              value={form.length}
              onChange={(e) => setField('length', e.target.value)}
              placeholder="如：长篇连载 / 短篇漫画（可选）"
              maxLength={50}
            />
          </div>

          <div className="add-manga-field">
            <label className="add-manga-label">原著网址</label>
            <input
              className="add-manga-input"
              value={form.originalUrl}
              onChange={(e) => setField('originalUrl', e.target.value)}
              placeholder="https://...（可选）"
              maxLength={255}
            />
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
            {submitting ? '保存中...' : '保存修改'}
          </button>
        </div>
      </form>
    </Modal>
  );
};

export default EditMangaModal;
