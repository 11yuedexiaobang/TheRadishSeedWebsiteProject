import React from 'react';
import { useNavigate } from 'react-router-dom';

interface Manga {
  id: string | number;
  title: string;
  originalTitle: string;
  author: string;
  artist: string;
  status: string;
  length: string;
  translationStatus: string;
  proofreadingStatus: string;
  typesettingStatus: string;
  publishingStatus: string;
  updateDate: string;
}

interface MangaListProps {
  mangas: Manga[];
}

// 状态 → 中文标签
function statusLabel(status: string): string {
  if (status === 'ongoing') return '连载中';
  if (status === 'completed') return '已完结';
  if (status === 'paused') return '暂停';
  return status || '';
}

const MangaList: React.FC<MangaListProps> = ({ mangas }) => {
  const navigate = useNavigate();

  const handleMangaClick = (mangaId: string | number) => {
    navigate(`/manga/${mangaId}`);
  };

  // 状态色彩类
  const getStatusClass = (status: string): string => {
    if (status === 'ongoing') return 'status-in-progress';
    if (status === 'completed') return 'status-completed';
    if (status === 'paused') return 'status-paused';
    return '';
  };

  // 生成封面图URL（使用占位图片服务；有真实封面时可用 manga.coverImage 替换）
  const generateCoverUrl = (id: string | number): string => {
    return `https://picsum.photos/seed/manga${id}/300/400`;
  };

  return (
    <div className="manga-list">
      <div className="manga-group">
        {mangas.map((manga) => (
          <div
            key={manga.id}
            className="manga-card"
            onClick={() => handleMangaClick(manga.id)}
            style={{ cursor: 'pointer' }}
          >
            <div className="manga-cover">
              <img
                src={generateCoverUrl(manga.id)}
                alt={manga.title}
                className="manga-cover-image"
              />
              <div className={`manga-status-badge ${getStatusClass(manga.status)}`}>
                {statusLabel(manga.status)}
              </div>
              {manga.updateDate && (
                <div className="manga-date-badge">{manga.updateDate}</div>
              )}
            </div>
            <div className="manga-info">
              <h3 className="manga-title">{manga.title}</h3>
              <p className="manga-original-title">{manga.originalTitle}</p>
              <div className="manga-author-info">
                <span>原作: {manga.author}</span>
                {manga.artist && <span className="manga-artist"> 作画: {manga.artist}</span>}
              </div>
              <div className="manga-card-meta">
                <span className={`manga-status ${getStatusClass(manga.status)}`}>
                  {statusLabel(manga.status)}
                </span>
                {manga.length && <span className="manga-length">{manga.length}</span>}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default MangaList;
