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

const MangaList: React.FC<MangaListProps> = ({ mangas }) => {
  const navigate = useNavigate();

  const handleMangaClick = (mangaId: string | number) => {
    navigate(`/manga/${mangaId}`);
  };
  // 获取状态类名的辅助函数
  const getStatusClass = (status: string): string => {
    if (status.includes("翻译中") || status.includes("校对中") || status.includes("嵌字中") || status.includes("审稿中")) {
      return "status-in-progress";
    } else if (status.includes("已翻译") || status.includes("已校对") || status.includes("已嵌字") || status.includes("已发布")) {
      return "status-completed";
    } else if (status.includes("招翻译") || status.includes("招校对") || status.includes("招嵌字") || status.includes("招审稿")) {
      return "status-recruiting";
    }
    return "";
  };

  // 生成随机封面图URL
  const generateCoverUrl = (id: string | number): string => {
    // 使用占位图片服务，根据ID生成不同的封面图
    return `https://picsum.photos/seed/manga${id}/300/400`;
  };

  // 将漫画数组分组，每组4个
  const groupMangas = (mangas: Manga[]): Manga[][] => {
    const groups: Manga[][] = [];
    for (let i = 0; i < mangas.length; i += 4) {
      groups.push(mangas.slice(i, i + 4));
    }
    return groups;
  };

  const mangaGroups = groupMangas(mangas);

  return (
    <div className="manga-list">
      {mangaGroups.map((group, groupIndex) => (
        <div key={groupIndex} className="manga-group">
          {group.map((manga) => (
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
                <div className="manga-status-badge">
                  {manga.status}
                </div>
              </div>
              <div className="manga-info">
                <h3 className="manga-title">{manga.title}</h3>
                <p className="manga-original-title">{manga.originalTitle}</p>
                <div className="manga-author-info">
                  <span>原作: {manga.author}</span>
                  {manga.artist && <span> 作画: {manga.artist}</span>}
                </div>
                <div className="manga-meta">
                  <span className="manga-length">{manga.length}</span>
                  <span className="manga-update-date">{manga.updateDate}</span>
                </div>
                <div className="manga-progress">
                  <div className={`progress-item translation ${getStatusClass(manga.translationStatus)}`}>
                    <span className="progress-label">翻译</span>
                    <span className="progress-status">{manga.translationStatus}</span>
                  </div>
                  <div className={`progress-item proofreading ${getStatusClass(manga.proofreadingStatus)}`}>
                    <span className="progress-label">校对</span>
                    <span className="progress-status">{manga.proofreadingStatus}</span>
                  </div>
                  <div className={`progress-item typesetting ${getStatusClass(manga.typesettingStatus)}`}>
                    <span className="progress-label">嵌字</span>
                    <span className="progress-status">{manga.typesettingStatus}</span>
                  </div>
                  <div className={`progress-item publishing ${getStatusClass(manga.publishingStatus)}`}>
                    <span className="progress-label">发布</span>
                    <span className="progress-status">{manga.publishingStatus}</span>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      ))}
    </div>
  );
};

export default MangaList;
