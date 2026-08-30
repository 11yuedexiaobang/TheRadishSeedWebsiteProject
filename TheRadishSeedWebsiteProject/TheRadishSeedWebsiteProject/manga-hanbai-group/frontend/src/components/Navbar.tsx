import React, { useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import Modal from './Modal';
import LoginModal from './LoginModal';
import RegisterModal from './RegisterModal';
import { useAuth } from '../contexts/AuthContext';
import { getUnreadCount, getNotifications, markNotificationRead, markAllNotificationsRead, Notification } from '../api/notifications';
import { getPublicSettings } from '../api/settings';

const DEFAULT_QR_URL = 'https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=http%3A%2F%2Flocalhost%3A3000';

const Navbar: React.FC = () => {
  const navigate = useNavigate();
  const { isAuthenticated, user, logout } = useAuth();
  const [siteName, setSiteName] = useState('萝卜子汉化组');
  const [qrImageUrl, setQrImageUrl] = useState(DEFAULT_QR_URL);
  const [notifCount, setNotifCount] = useState(0);
  const [notifList, setNotifList] = useState<Notification[]>([]);
  const [notifOpen, setNotifOpen] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const userMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isAuthenticated) {
      setNotifCount(0);
      return;
    }
    const refresh = async () => {
      try {
        const { count } = await getUnreadCount();
        setNotifCount(count);
      } catch {
        // 忽略
      }
    };
    refresh();
    const timer = setInterval(refresh, 30000);
    return () => clearInterval(timer);
  }, [isAuthenticated]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(e.target as Node)) {
        setUserMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleNotifToggle = async () => {
    const next = !notifOpen;
    setNotifOpen(next);
    if (next) {
      try {
        const result = await getNotifications(1, 10);
        setNotifList(result.data);
        // 打开下拉时同步刷新未读数（列表接口返回权威 unreadCount）
        if (typeof result.unreadCount === 'number') {
          setNotifCount(result.unreadCount);
        }
      } catch {
        setNotifList([]);
      }
    }
  };

  const handleNotifRead = async (id: string) => {
    try {
      await markNotificationRead(id);
      setNotifList((prev) => prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)));
      setNotifCount((c) => Math.max(0, c - 1));
    } catch {
      // 忽略
    }
  };

  const handleNotifReadAll = async () => {
    try {
      await markAllNotificationsRead();
      setNotifList((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setNotifCount(0);
    } catch {
      // 忽略
    }
  };
  const [theme, setTheme] = useState<string>(() => {
    const savedTheme = localStorage.getItem('theme');
    if (savedTheme) {
      return savedTheme;
    }
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  });
  
  const [isVisible, setIsVisible] = useState(true);
  const [prevScrollPos, setPrevScrollPos] = useState(0);
  const [isJoinModalOpen, setIsJoinModalOpen] = useState(false);
  const [isLoginModalOpen, setIsLoginModalOpen] = useState(false);
  const [isRegisterModalOpen, setIsRegisterModalOpen] = useState(false);
  const [isQRCodeModalOpen, setIsQRCodeModalOpen] = useState(false);

  useEffect(() => {
    // 读取后端公开设置（站点名、加入二维码）
    getPublicSettings()
      .then((s) => {
        setSiteName(s.siteName);
        if (s.joinQrImageUrl) setQrImageUrl(s.joinQrImageUrl);
      })
      .catch(() => {
        // 忽略，使用默认值
      });
  }, []);

  // 支持首页等位置通过自定义事件打开"加入"弹窗
  useEffect(() => {
    const handleOpenJoin = () => setIsJoinModalOpen(true);
    window.addEventListener('openJoinModal', handleOpenJoin);
    return () => window.removeEventListener('openJoinModal', handleOpenJoin);
  }, []);

  // 未登录访问受限页面时，回首页自动弹出登录弹窗
  useEffect(() => {
    const handleOpenLogin = () => setIsLoginModalOpen(true);
    window.addEventListener('openLoginModal', handleOpenLogin);
    return () => window.removeEventListener('openLoginModal', handleOpenLogin);
  }, []);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('theme', theme);
  }, [theme]);
  
  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    
    const handleSystemThemeChange = (event: MediaQueryListEvent) => {
      const savedTheme = localStorage.getItem('theme');
      if (!savedTheme) {
        setTheme(event.matches ? 'dark' : 'light');
      }
    };
    
    mediaQuery.addEventListener('change', handleSystemThemeChange);
    
    return () => mediaQuery.removeEventListener('change', handleSystemThemeChange);
  }, []);
  
  useEffect(() => {
    const handleScroll = () => {
      const currentScrollPos = window.pageYOffset;
      
      if (currentScrollPos === 0) {
        setIsVisible(true);
      } else {
        setIsVisible(prevScrollPos > currentScrollPos);
      }
      
      setPrevScrollPos(currentScrollPos);
    };
    
    window.addEventListener('scroll', handleScroll);
    
    return () => window.removeEventListener('scroll', handleScroll);
  }, [prevScrollPos]);

  const toggleTheme = () => {
    setTheme(prevTheme => prevTheme === 'light' ? 'dark' : 'light');
  };
  
  const handleJoinButtonClick = () => {
    setIsJoinModalOpen(true);
  };
  
  const handleCloseJoinModal = () => {
    setIsJoinModalOpen(false);
  };

  const handleJoinNowClick = () => {
    setIsJoinModalOpen(false);
    setIsQRCodeModalOpen(true);
  };

  const handleCloseQRCodeModal = () => {
    setIsQRCodeModalOpen(false);
  };

  const handleLoginButtonClick = (e: React.MouseEvent) => {
    e.preventDefault();
    setIsLoginModalOpen(true);
  };

  const handleCloseLoginModal = () => {
    setIsLoginModalOpen(false);
  };

  const handleSwitchToRegister = () => {
    setIsLoginModalOpen(false);
    setIsRegisterModalOpen(true);
  };

  const handleSwitchToLogin = () => {
    setIsRegisterModalOpen(false);
    setIsLoginModalOpen(true);
  };

  const handleCloseRegisterModal = () => {
    setIsRegisterModalOpen(false);
  };

  const handleForgotPassword = () => {
    navigate('/forgot-password');
  };

  const handleLogout = async () => {
    setUserMenuOpen(false);
    await logout();
    navigate('/');
  };

  const handleGoToProfile = () => {
    setUserMenuOpen(false);
    navigate('/profile');
  };

  // 从任意页面回到「我的项目」工作台
  const handleGoToDashboard = () => {
    setUserMenuOpen(false);
    navigate('/dashboard');
  };

  const handleGoToAdmin = () => {
    if (isAuthenticated) {
      navigate('/admin');
    } else {
      setIsLoginModalOpen(true);
    }
  };

  return (
    <>
      <header className={`navbar ${isVisible ? 'navbar-visible' : 'navbar-hidden'}`}>
        <div className="navbar-content">
          <div className="navbar-title">
            <a href="/" className="navbar-link">
              {siteName}
            </a>
          </div>
          <div className="navbar-actions">
            <button 
              className="theme-toggle" 
              onClick={toggleTheme}
              aria-label="切换主题"
            >
              {theme === 'light' ? '🌙' : '☀️'}
            </button>
            {isAuthenticated && (
              <div className="navbar-notifications" ref={notifRef}>
                <button
                  className="navbar-button notification-bell"
                  onClick={handleNotifToggle}
                  aria-label={notifCount > 0 ? `通知，${notifCount} 条未读` : '通知'}
                >
                  🔔
                  {notifCount > 0 && (
                    <span className="notification-badge">{notifCount > 99 ? '99+' : notifCount}</span>
                  )}
                </button>
                {notifOpen && (
                  <div className="notification-dropdown">
                    <div className="notification-dropdown-header">
                      <span>通知</span>
                      <button className="notification-read-all" onClick={handleNotifReadAll}>全部已读</button>
                    </div>
                    <div className="notification-list">
                      {notifList.length === 0 && (
                        <div className="notification-empty">暂无通知</div>
                      )}
                      {notifList.map((n) => (
                        <div
                          key={n.id}
                          className={`notification-item ${n.isRead ? '' : 'unread'}`}
                          onClick={() => handleNotifRead(n.id)}
                        >
                          <div className="notification-item-title">{n.title}</div>
                          {n.content && <div className="notification-item-content">{n.content}</div>}
                          <div className="notification-item-time">
                            {new Date(n.createdAt).toLocaleString()}
                          </div>
                        </div>
                      ))}
                      <div className="notification-dropdown-footer">
                        <button
                          className="notification-view-all"
                          onClick={() => {
                            setNotifOpen(false);
                            navigate('/notifications');
                          }}
                        >
                          查看全部通知 →
                        </button>
                      </div>
                    </div>
                </div>
              )}
            </div>
            )}
            {isAuthenticated && (
              <div className="navbar-user" ref={userMenuRef}>
                <button
                  className="navbar-button user-menu-button"
                  onClick={() => setUserMenuOpen(!userMenuOpen)}
                  aria-label="用户菜单"
                >
                  {user?.name || user?.username || '我的'}
                </button>
                {userMenuOpen && (
                  <div className="notification-dropdown user-dropdown">
                    <button className="notification-dropdown-item" onClick={handleGoToDashboard}>
                      我的项目（工作台）
                    </button>
                    <button className="notification-dropdown-item" onClick={handleGoToProfile}>
                      个人资料
                    </button>
                    <button className="notification-dropdown-item" onClick={handleLogout}>
                      退出登录
                    </button>
                  </div>
                )}
              </div>
            )}
            <button 
              className="navbar-button admin-button" 
              onClick={handleGoToAdmin}
              aria-label="管理员入口"
            >
              管理员
            </button>
            {isAuthenticated && (
              <button
                className="navbar-button dashboard-button"
                onClick={handleGoToDashboard}
                aria-label="我的项目工作台"
              >
                工作台
              </button>
            )}
            <button 
              className="navbar-button join-button" 
              onClick={handleJoinButtonClick}
              aria-label="点我加入萝卜子"
            >
              点我加入萝卜子
            </button>
            <button 
              className="navbar-button" 
              onClick={handleLoginButtonClick}
            >
              点我登录
            </button>
          </div>
        </div>
      </header>
      
      <Modal 
        isOpen={isJoinModalOpen} 
        onClose={handleCloseJoinModal} 
        title="加入萝卜子汉化组"
      >
        <div className="join-modal-content">
          <p>欢迎加入萝卜子汉化组！我们是一个专注漫画汉化的小团队，正在招募热爱漫画的你。</p>
          <p>可参与岗位：<strong>翻译 · 校对 · 嵌字 · 修图 · 审稿</strong></p>
          <p>新手友好、大佬带队，作品发布后你的名字会出现在制作名单里。</p>
          <button className="join-button" onClick={handleJoinNowClick}>立即加入</button>
        </div>
      </Modal>

      <LoginModal 
        isOpen={isLoginModalOpen}
        onClose={handleCloseLoginModal}
        onSwitchToRegister={handleSwitchToRegister}
        onForgotPassword={handleForgotPassword}
      />

      <RegisterModal 
        isOpen={isRegisterModalOpen}
        onClose={handleCloseRegisterModal}
        onSwitchToLogin={handleSwitchToLogin}
      />

      <Modal 
        isOpen={isQRCodeModalOpen} 
        onClose={handleCloseQRCodeModal} 
        title="加入交流群"
      >
        <div className="qrcode-modal-content">
          <p>扫码加入我们的 QQ 交流群，获取最新汉化进度与招募信息：</p>
          <div className="qrcode-container">
            <img
              src={qrImageUrl}
              alt="加入萝卜子汉化组二维码"
              className="qrcode-image"
              onError={(e) => {
                (e.target as HTMLImageElement).src = DEFAULT_QR_URL;
              }}
            />
          </div>
          <p className="qrcode-note">加群请备注：汉化组 + 想参与的岗位（如：汉化组·翻译）</p>
        </div>
      </Modal>
    </>
  );
};

export default Navbar;
