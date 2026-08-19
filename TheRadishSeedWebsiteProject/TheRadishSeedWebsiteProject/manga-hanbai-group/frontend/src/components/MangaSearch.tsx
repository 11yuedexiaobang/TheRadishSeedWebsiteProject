import React, { useState } from 'react';

interface MangaSearchProps {
  onSearch: (query: string) => void;
  onStatusFilter?: (status: string) => void;
}

const MangaSearch: React.FC<MangaSearchProps> = ({ onSearch, onStatusFilter }) => {
  const [title, setTitle] = useState('');
  const [originalTitle, setOriginalTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [serialStatus, setSerialStatus] = useState('');
  const [length, setLength] = useState('');

  const handleSearch = () => {
    // 合并搜索条件
    const query = `${title} ${originalTitle} ${author}`.trim();
    onSearch(query);
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSearch();
    }
  };

  const handleStatusTagClick = (status: string) => {
    if (onStatusFilter) {
      onStatusFilter(status);
    }
  };

  return (
    <div className="manga-search">
      <div className="search-container">
        <div className="search-field">
          <span className="search-label">甄选漫画译名:</span>
          <input
            id="title"
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="输入就可以搜索译名了！"
          />
        </div>
        
        <div className="search-field">
          <span className="search-label">漫画原名:</span>
          <input
            id="originalTitle"
            type="text"
            value={originalTitle}
            onChange={(e) => setOriginalTitle(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="输入就可以搜索原名了！"
          />
        </div>
        
        <div className="search-field">
          <span className="search-label">漫画作者:</span>
          <input
            id="author"
            type="text"
            value={author}
            onChange={(e) => setAuthor(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="输入就可以搜索作者了！"
          />
        </div>
        
        <div className="search-field">
          <span className="search-label">连载状况:</span>
          <select
            id="serialStatus"
            value={serialStatus}
            onChange={(e) => setSerialStatus(e.target.value)}
          >
            <option value="">在这里选连载状况！</option>
            <option value="连载中">连载中</option>
            <option value="已完结">已完结</option>
            <option value="暂停">暂停</option>
          </select>
        </div>
        
        <div className="search-field">
          <span className="search-label">长篇短篇:</span>
          <select
            id="length"
            value={length}
            onChange={(e) => setLength(e.target.value)}
          >
            <option value="">在这里选长短篇！</option>
            <option value="长篇连载">长篇连载</option>
            <option value="短篇漫画">短篇漫画</option>
            <option value="漫画合集">漫画合集</option>
          </select>
        </div>

        <div className="search-field search-field-status">
          <span className="search-label">状态筛选:</span>
          <div className="status-tags">
            <span 
              className="status-tag"
              onClick={() => handleStatusTagClick('已翻译')}
            >
              已翻译
            </span>
            <span 
              className="status-tag"
              onClick={() => handleStatusTagClick('已校对')}
            >
              已校对
            </span>
            <span 
              className="status-tag"
              onClick={() => handleStatusTagClick('已嵌字')}
            >
              已嵌字
            </span>
            <span 
              className="status-tag"
              onClick={() => handleStatusTagClick('已发布')}
            >
              已发布
            </span>
          </div>
        </div>
      </div>
      
      <div className="search-actions">
        <button 
          className="search-btn search-btn-primary"
          onClick={handleSearch}
        >
          搜索
        </button>
        <button 
          className="search-btn search-btn-secondary"
          onClick={() => {
            setTitle('');
            setOriginalTitle('');
            setAuthor('');
            setSerialStatus('');
            setLength('');
            onSearch('');
          }}
        >
          重置
        </button>
      </div>
    </div>
  );
};

export default MangaSearch;