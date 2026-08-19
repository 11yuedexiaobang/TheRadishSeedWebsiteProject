import React from 'react';
import { Link } from 'react-router-dom';

const NotFound: React.FC = () => {
  return (
    <div className="not-found-page">
      <div className="not-found-code">404</div>
      <h1 className="not-found-title">页面不存在</h1>
      <p className="not-found-message">你访问的页面不存在或已被移除。</p>
      <Link to="/" className="btn btn-primary">
        返回首页
      </Link>
    </div>
  );
};

export default NotFound;
