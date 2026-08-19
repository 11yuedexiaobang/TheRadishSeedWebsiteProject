import React from 'react';

interface PaginationProps {
  currentPage: number;
  totalPages: number;
  totalItems: number;
  itemsPerPage: number;
  onPageChange: (pageNumber: number) => void;
  onItemsPerPageChange?: (itemsPerPage: number) => void;
}

const Pagination: React.FC<PaginationProps> = ({ 
  currentPage, 
  totalPages, 
  totalItems, 
  itemsPerPage, 
  onPageChange, 
  onItemsPerPageChange 
}) => {
  // 生成页码数组
  const getPageNumbers = () => {
    const pageNumbers = [];
    const maxVisiblePages = 5;
    
    if (totalPages <= maxVisiblePages) {
      // 如果总页数少于或等于最大显示页数，显示所有页码
      for (let i = 1; i <= totalPages; i++) {
        pageNumbers.push(i);
      }
    } else {
      // 如果总页数多于最大显示页数，显示当前页附近的页码
      let startPage = Math.max(1, currentPage - Math.floor(maxVisiblePages / 2));
      const endPage = Math.min(totalPages, startPage + maxVisiblePages - 1);
      
      // 如果结束页距离总页数还有差距，调整起始页
      if (endPage - startPage + 1 < maxVisiblePages) {
        startPage = Math.max(1, endPage - maxVisiblePages + 1);
      }
      
      for (let i = startPage; i <= endPage; i++) {
        pageNumbers.push(i);
      }
      
      // 添加省略号
      if (startPage > 1) {
        pageNumbers.unshift(-1); // -1 表示省略号
        pageNumbers.unshift(1);
      }
      
      if (endPage < totalPages) {
        pageNumbers.push(-2); // -2 表示省略号
        pageNumbers.push(totalPages);
      }
    }
    
    return pageNumbers;
  };

  const pageNumbers = getPageNumbers();
  
  // 计算当前页显示的条目范围
  const firstItem = (currentPage - 1) * itemsPerPage + 1;
  const lastItem = Math.min(currentPage * itemsPerPage, totalItems);

  return (
    <div className="pagination">
      <div className="pagination-info">
        <span>
          共 <span className="pagination-current">{totalItems}</span> 条数据
        </span>
        <span>
          显示第 <span className="pagination-current">{firstItem}</span>-<span className="pagination-current">{lastItem}</span> 条
        </span>
      </div>
      
      <div className="pagination-pages">
        {/* 上一页按钮 */}
        <button
          className={`pagination-button ${currentPage === 1 ? 'disabled' : ''}`}
          onClick={() => onPageChange(currentPage - 1)}
          disabled={currentPage === 1}
          aria-label="上一页"
        >
          &lt;
        </button>

        {/* 页码按钮 */}
        {pageNumbers.map((number) => {
          if (number === -1 || number === -2) {
            return <span key={number} className="pagination-ellipsis">...</span>;
          }
          
          return (
            <button
              key={number}
              className={`pagination-button ${currentPage === number ? 'active' : ''}`}
              onClick={() => onPageChange(number)}
              aria-label={`第 ${number} 页`}
            >
              {number}
            </button>
          );
        })}

        {/* 下一页按钮 */}
        <button
          className={`pagination-button ${currentPage === totalPages ? 'disabled' : ''}`}
          onClick={() => onPageChange(currentPage + 1)}
          disabled={currentPage === totalPages}
          aria-label="下一页"
        >
          &gt;
        </button>
      </div>
      
      {onItemsPerPageChange && (
        <div className="pagination-per-page">
          <span>每页显示:</span>
          <select 
            value={itemsPerPage} 
            onChange={(e) => onItemsPerPageChange(Number(e.target.value))}
            aria-label="每页显示数量"
          >
            <option value={10}>10</option>
            <option value={20}>20</option>
            <option value={30}>30</option>
            <option value={50}>50</option>
            <option value={100}>100</option>
          </select>
        </div>
      )}
    </div>
  );
};

export default Pagination;