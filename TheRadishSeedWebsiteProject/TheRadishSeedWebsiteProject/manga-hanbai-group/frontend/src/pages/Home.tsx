import React, { useState, useEffect, useCallback } from 'react';
import Navbar from '../components/Navbar.tsx';
import Carousel from '../components/Carousel.tsx';
import MangaSearch from '../components/MangaSearch.tsx';
import MangaList from '../components/MangaList.tsx';
import Pagination from '../components/Pagination.tsx';
import { getMangas, Manga } from '../api/manga';

// 后端漫画数据 → 列表卡片字段映射
const toCard = (m: Manga) => ({
  id: m.id,
  title: m.title,
  originalTitle: m.originalTitle || '',
  author: m.author || '',
  artist: m.artist || '',
  status: m.status,
  length: m.length || '',
  translationStatus: m.status,
  proofreadingStatus: m.status,
  typesettingStatus: m.status,
  publishingStatus: m.status,
  updateDate: formatUpdateDate(m.updatedAt),
});

function formatUpdateDate(dateStr?: string): string {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return dateStr;
  return `${d.getFullYear()} / ${d.getMonth() + 1} / ${d.getDate()}   ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

const Home: React.FC = () => {
  const [currentPage, setCurrentPage] = useState(1);
  const [mangaList, setMangaList] = useState<any[]>([]);
  const [filteredMangaList, setFilteredMangaList] = useState<any[]>([]);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [total, setTotal] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [apiDown, setApiDown] = useState(false);

  const fetchMangas = useCallback(async (query: string = '', status: string = '') => {
    setIsLoading(true);
    try {
      const result = await getMangas({
        page: 1,
        limit: 50,
        search: query || undefined,
        status: status || undefined,
      });
      const cards = result.data.map(toCard);
      setMangaList(cards);
      setFilteredMangaList(cards);
      setTotal(result.total);
      setApiDown(false);
    } catch (error) {
      console.error('获取漫画失败:', error);
      setApiDown(true);
      setFilteredMangaList([]);
      setTotal(0);
    } finally {
      setIsLoading(false);
      setCurrentPage(1);
    }
  }, []);

  useEffect(() => {
    fetchMangas();
  }, [fetchMangas]);

  // 处理搜索（走后端接口）
  const handleSearch = useCallback((query: string) => {
    setSearchQuery(query);
    fetchMangas(query);
  }, [fetchMangas]);

  // 状态标签筛选（对已加载数据前端过滤）
  const handleStatusTagClick = useCallback((status: string) => {
    setIsLoading(true);
    setTimeout(() => {
      if (!status) {
        setFilteredMangaList(mangaList);
      } else {
        const filtered = mangaList.filter((manga) =>
          [manga.translationStatus, manga.proofreadingStatus, manga.typesettingStatus, manga.publishingStatus].includes(status),
        );
        setFilteredMangaList(filtered);
      }
      setIsLoading(false);
      setCurrentPage(1);
    }, 300);
  }, [mangaList]);

  // 处理每页显示数量变化
  const handleItemsPerPageChange = (newItemsPerPage: number) => {
    setItemsPerPage(newItemsPerPage);
    setCurrentPage(1);
  };

  // 分页逻辑
  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentItems = filteredMangaList.slice(indexOfFirstItem, indexOfLastItem);
  const totalPages = Math.ceil(filteredMangaList.length / itemsPerPage);

  const handlePageChange = (pageNumber: number) => {
    setCurrentPage(pageNumber);
  };

  const renderLoading = () => (
    <div className="loading-container">
      <div className="loading-spinner"></div>
      <p className="loading-text">搜索中...</p>
    </div>
  );

  const renderEmptyState = () => (
    <div className="empty-state">
      <div className="empty-icon">🔍</div>
      <h3>没有找到匹配的漫画</h3>
      <p>{apiDown ? '后端服务未连接，请确认后端已启动。' : '尝试使用不同的关键词或状态标签进行搜索'}</p>
      <button
        className="empty-reset-btn"
        onClick={() => handleSearch('')}
      >
        重置搜索
      </button>
    </div>
  );

  const renderSearchInfo = () => {
    if (!searchQuery) return null;
    return (
      <div className="search-info">
        <p>
          {total > 0
            ? `找到 ${total} 个匹配的漫画`
            : '没有找到匹配的漫画'}
        </p>
      </div>
    );
  };

  return (
    <div className="app-container">
      <Navbar />
      <div className="container">
        <Carousel />

        <MangaSearch onSearch={handleSearch} onStatusFilter={handleStatusTagClick} />

        {apiDown && (
          <div className="api-down-banner">
            后端服务未连接，无法加载漫画数据。请先启动后端（npm run start:dev）。
          </div>
        )}

        {renderSearchInfo()}

        {isLoading ? (
          renderLoading()
        ) : filteredMangaList.length === 0 ? (
          renderEmptyState()
        ) : (
          <>
            <MangaList mangas={currentItems} />
            <Pagination
              currentPage={currentPage}
              totalPages={totalPages}
              totalItems={filteredMangaList.length}
              itemsPerPage={itemsPerPage}
              onPageChange={handlePageChange}
              onItemsPerPageChange={handleItemsPerPageChange}
            />
          </>
        )}
      </div>
    </div>
  );
};

export default Home;
