import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getMangaById, getMangaMembers, getMangaChapters, getMangaBonus, Manga as MangaDetail } from '../api/manga';
import { getSubmissions, SUBMISSION_STAGE_LABEL } from '../api/submission';
import { createApplication } from '../api/application';
import { useAuth } from '../contexts/AuthContext';
import { toast } from '../services/toast';
import '../styles/manga-detail.scss';

// 类型定义
interface Member {
  id: string;
  userId: string;
  code: string;
  role: string;
  position: string;
  positionType: string;
  firstContact: string;
  lastSubmission: string;
}

interface Chapter {
  id: string;
  chapterNumber: number;
  title?: string;
  releaseDate?: string;
}

interface Bonus {
  id: string;
  title: string;
  content?: string;
  releaseDate?: string;
}

// 岗位标签映射
const positionTagMap: Record<string, { text: string; class: string }> = {
  translate: { text: '翻译', class: 'translate' },
  proofread: { text: '校对', class: 'proofread' },
  typeset: { text: '嵌字', class: 'typeset' },
  review: { text: '审核', class: 'review' },
  supervision: { text: '监修', class: 'supervision' }
};

// 后端岗位字符串 → positionType
function mapPosition(position: string): string {
  if (position.includes('监修')) return 'supervision';
  if (position.includes('校对')) return 'proofread';
  if (position.includes('嵌字')) return 'typeset';
  if (position.includes('审')) return 'review';
  return 'translate';
}

function formatDate(dateStr?: string): string {
  if (!dateStr) return '-';
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return dateStr;
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

// 状态 → 中文标签
function statusLabel(status: string): string {
  if (status === 'ongoing') return '连载中';
  if (status === 'completed') return '已完结';
  if (status === 'paused') return '暂停';
  return status || '';
}

// 章节号显示：支持小数子话（3.0 → 3，3.1 → 3.1，2.5 → 2.5）
function formatChapterNumber(n: number): string {
  const v = Number(n);
  if (Number.isNaN(v)) return String(n);
  return String(Math.round(v * 100) / 100);
}

// 空状态图标组件
const EmptyIcon: React.FC = () => (
  <svg viewBox="0 0 80 80" fill="none" xmlns="http://www.w3.org/2000/svg">
    <path
      d="M40 70C56.5685 70 70 56.5685 70 40C70 23.4315 56.5685 10 40 10C23.4315 10 10 23.4315 10 40C10 56.5685 23.4315 70 40 70Z"
      stroke="currentColor"
      strokeWidth="2"
      strokeDasharray="4 4"
    />
    <path
      d="M30 35L35 40L30 45"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M50 35L45 40L50 45"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M38 50H42"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
    />
  </svg>
);

const MangaDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { isAuthenticated, user } = useAuth();
  const [pageSize, setPageSize] = useState(10);
  const [chapterPage, setChapterPage] = useState(1);
  const [bonusPage, setBonusPage] = useState(1);
  const [selectedChapter, setSelectedChapter] = useState<number | null>(null);
  const [applying, setApplying] = useState(false);

  // 状态管理
  const [mangaDetail, setMangaDetail] = useState<MangaDetail | null>(null);
  const [members, setMembers] = useState<Member[]>([]);
  const [chapters, setChapters] = useState<Chapter[]>([]);
  const [bonus, setBonus] = useState<Bonus[]>([]);
  const [submissions, setSubmissions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // 从API获取数据
  useEffect(() => {
    const fetchMangaData = async () => {
      setLoading(true);
      setError(null);

      try {
        const mangaId = id || '1';
        const [mangaData, membersData, chaptersData, bonusData] = await Promise.all([
          getMangaById(mangaId),
          getMangaMembers(mangaId),
          getMangaChapters(mangaId, { page: 1, limit: 100 }),
          getMangaBonus(mangaId),
        ]);

        setMangaDetail(mangaData);
        setMembers(membersData.map((m: any) => ({
          id: m.id,
          userId: m.user?.id,
          code: m.user?.username || m.userId,
          role: m.role || '组员',
          position: m.position || '翻译',
          positionType: mapPosition(m.position || '翻译'),
          firstContact: formatDate(m.firstContact),
          lastSubmission: formatDate(m.lastSubmission),
        })));
        setChapters(chaptersData.data);
        setBonus(bonusData);
        // 稿件流程（按所属项目拉取）
        try {
          const subRes = await getSubmissions(1, 100, undefined, mangaData.projectId);
          setSubmissions(subRes.data || []);
        } catch {
          setSubmissions([]);
        }
      } catch (err) {
        console.error('获取漫画数据失败:', err);
        setError('获取漫画数据失败，请稍后重试');
      } finally {
        setLoading(false);
      }
    };

    fetchMangaData();
  }, [id]);

  // 计算总章节数
  const totalChapters = chapters.length;

  // 当前用户是否已是该作品所在项目的成员（是则无需"申请加入"）
  const isMember = !!(user && members.some((m) => m.userId === user.id));

  // 申请成为常驻组员（向漫画所属项目提交入组申请）
  const handleApplyResident = async () => {
    if (!isAuthenticated) {
      toast.info('请先登录后再申请加入');
      setTimeout(() => window.dispatchEvent(new Event('openLoginModal')), 120);
      navigate('/');
      return;
    }
    if (!mangaDetail) return;

    const skillsInput = window.prompt('请输入你的技能（用逗号分隔，如：日语N1, 校对）');
    if (skillsInput === null) return;
    const skills = skillsInput.split(',').map((s) => s.trim()).filter(Boolean);
    if (skills.length === 0) {
      toast.error('请至少填写一个技能');
      return;
    }
    const experience = window.prompt('请输入相关经验（可留空）') || '';

    setApplying(true);
    try {
      await createApplication({
        projectId: mangaDetail.projectId,
        skills,
        experience,
      });
      toast.success('申请已提交，请等待审核');
    } catch (error: any) {
      toast.error(error.response?.data?.message || '申请提交失败，请重试');
    } finally {
      setApplying(false);
    }
  };

  // 处理页码跳转
  const handlePageChange = (page: number, type: 'chapter' | 'bonus') => {
    if (type === 'chapter') {
      setChapterPage(page);
    } else {
      setBonusPage(page);
    }
  };

  // 渲染分页按钮
  const renderPagination = (current: number, total: number, type: 'chapter' | 'bonus') => {
    const buttons = [];
    const maxButtons = 5;
    let start = Math.max(1, current - Math.floor(maxButtons / 2));
    const end = Math.min(total, start + maxButtons - 1);

    if (end - start < maxButtons - 1) {
      start = Math.max(1, end - maxButtons + 1);
    }

    for (let i = start; i <= end; i++) {
      buttons.push(
        <button
          key={i}
          className={`pagination-btn ${i === current ? 'active' : ''}`}
          onClick={() => handlePageChange(i, type)}
        >
          {i}
        </button>
      );
    }

    return buttons;
  };

  // 顶部导航栏：仅返回首页按钮
  const renderTopBar = () => (
    <header className="manga-detail-topbar">
      <button className="manga-detail-back" onClick={() => navigate('/')} aria-label="返回首页">
        ← 返回首页
      </button>
    </header>
  );

  // 加载状态
  if (loading) {
    return (
      <div className="manga-detail-page">
        {renderTopBar()}
        <div className="loading-state">
          <div className="loading-spinner"></div>
          <div className="loading-text">加载中...</div>
        </div>
      </div>
    );
  }

  // 错误状态
  if (error) {
    return (
      <div className="manga-detail-page">
        {renderTopBar()}
        <div className="error-state">
          <div className="error-icon">❌</div>
          <div className="error-text">{error}</div>
          <button 
            className="btn btn-primary" 
            onClick={() => window.location.reload()}
          >
            重试
          </button>
        </div>
      </div>
    );
  }

  // 数据未加载完成
  if (!mangaDetail) {
    return (
      <div className="manga-detail-page">
        {renderTopBar()}
        <div className="empty-state">
          <div className="empty-icon">
            <EmptyIcon />
          </div>
          <div className="empty-text">漫画信息不存在</div>
        </div>
      </div>
    );
  }

  return (
    <div className="manga-detail-page">
      {renderTopBar()}
      <div className="manga-detail-container">
        {/* 头部区域 - 封面和基本信息 */}
        <div className="manga-header">
          <div className="manga-cover-section">
            <div className="manga-cover-wrapper">
              <img
                src={mangaDetail.coverImage || `https://picsum.photos/seed/manga${mangaDetail.id}/300/400`}
                alt={mangaDetail.title}
                className="manga-cover-image"
              />
            </div>
          </div>

          <div className="manga-info-section">
            <h1 className="manga-title">{mangaDetail.title}</h1>
            <p className="manga-original-title">{mangaDetail.originalTitle}</p>

            <div className="manga-info-table">
              <div className="manga-info-row">
                <div className="manga-info-cell">
                  <span className="manga-info-label">漫画译名</span>
                  <span className="manga-info-value highlight">{mangaDetail.title}</span>
                </div>
                <div className="manga-info-cell">
                  <span className="manga-info-label">漫画原名</span>
                  <span className="manga-info-value">{mangaDetail.originalTitle}</span>
                </div>
              </div>
              <div className="manga-info-row">
                <div className="manga-info-cell">
                  <span className="manga-info-label">原作</span>
                  <span className="manga-info-value">{mangaDetail.author}</span>
                </div>
                <div className="manga-info-cell">
                  <span className="manga-info-label">作画</span>
                  <span className="manga-info-value">{mangaDetail.artist}</span>
                </div>
              </div>
              <div className="manga-info-row">
                <div className="manga-info-cell">
                  <span className="manga-info-label">漫画状态</span>
                  <span className="manga-info-value highlight">{statusLabel(mangaDetail.status)}</span>
                </div>
                <div className="manga-info-cell">
                  <span className="manga-info-label">长篇短篇</span>
                  <span className="manga-info-value success">{mangaDetail.length}</span>
                </div>
              </div>
              <div className="manga-info-row">
                <div className="manga-info-cell">
                  <span className="manga-info-label">漫画杂志</span>
                  <span className="manga-info-value">{mangaDetail.magazine}</span>
                </div>
                <div className="manga-info-cell">
                  <span className="manga-info-label">连载状况</span>
                  <span className="manga-info-value success">{statusLabel(mangaDetail.status)}</span>
                </div>
              </div>
              <div className="manga-info-row">
                <div className="manga-info-cell">
                  <span className="manga-info-label">创建时间</span>
                  <span className="manga-info-value">{formatDate(mangaDetail.createdAt)}</span>
                </div>
                <div className="manga-info-cell">
                  <span className="manga-info-label">最近更新</span>
                  <span className="manga-info-value">{formatDate(mangaDetail.updatedAt)}</span>
                </div>
              </div>
              {mangaDetail.originalUrl && (
                <div className="manga-info-row">
                  <div className="manga-info-cell manga-info-cell-full">
                    <span className="manga-info-label">原著网址</span>
                    <a className="manga-info-value link" href={mangaDetail.originalUrl} target="_blank" rel="noopener noreferrer">
                      {mangaDetail.originalUrl}
                    </a>
                  </div>
                </div>
              )}
            </div>

            <div className="manga-synopsis">
              <div className="manga-synopsis-label">简介:</div>
              <div className="manga-synopsis-content">{mangaDetail.synopsis}</div>
            </div>
          </div>
        </div>

        {/* 常驻组员区域 */}
        <div className="members-section">
          <div className="section-header">
            <h2 className="section-title">『{mangaDetail.title}』的常驻组员</h2>
            <div className="section-action">
              {!isMember && (
                <button className="btn btn-outline btn-sm" onClick={handleApplyResident} disabled={applying}>
                  {applying ? '提交中...' : '申请成为常驻组员'}
                </button>
              )}
            </div>
          </div>

          <div className="members-table-wrapper">
            <table className="members-table">
              <thead>
                <tr>
                  <th>序号</th>
                  <th>组员唯一代号</th>
                  <th>组员职阶</th>
                  <th>常驻的岗位</th>
                  <th>初次接触协议</th>
                  <th>上次交稿时间</th>
                  <th>操作</th>
                </tr>
              </thead>
              <tbody>
                {members.length > 0 ? (
                  members.map((member, index) => (
                    <tr key={member.id}>
                      <td className="member-index">{index + 1}</td>
                      <td className="member-code">{member.code}</td>
                      <td className="member-role">{member.role}</td>
                      <td>
                        <span className={`position-tag ${positionTagMap[member.positionType].class}`}>
                          {positionTagMap[member.positionType].text}
                        </span>
                      </td>
                      <td className="time-cell">{member.firstContact}</td>
                      <td className="time-cell">{member.lastSubmission}</td>
                      <td>
                        <span className="resident-badge">已常驻</span>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={7} className="empty-cell">
                      <div className="empty-state">
                        <div className="empty-icon">
                          <EmptyIcon />
                        </div>
                        <div className="empty-text">暂无常驻组员</div>
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* 稿件流程（该漫画所属项目） */}
        <div className="members-section">
          <div className="section-header">
            <h2 className="section-title">『{mangaDetail.title}』的稿件流程</h2>
            <div className="section-action">
              <button
                className="btn btn-outline btn-sm"
                onClick={() => navigate(`/project/${mangaDetail.projectId}`)}
              >
                进入完整项目流程（提交/审核）
              </button>
            </div>
          </div>
          {submissions.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon"><EmptyIcon /></div>
              <div className="empty-text">暂无稿件，可进入完整项目流程提交</div>
            </div>
          ) : (
            <div className="manga-info-table" style={{ marginTop: 0 }}>
              {submissions.map((sub) => (
                <div key={sub.id} className="manga-info-row">
                  <div className="manga-info-cell">
                    <span className="manga-info-label">章节</span>
                    <span className="manga-info-value">第{sub.chapter}话 · {sub.type}</span>
                  </div>
                  <div className="manga-info-cell">
                    <span className="manga-info-label">提交人</span>
                    <span className="manga-info-value">{sub.user?.username || '-'}</span>
                  </div>
                  <div className="manga-info-cell">
                    <span className="manga-info-label">阶段</span>
                    <span className={`wf-stage wf-${sub.status}`}>{SUBMISSION_STAGE_LABEL[sub.status] || sub.status}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* 单话列表区域 */}
        <div className="chapters-section">
          <div className="section-header">
            <h2 className="section-title">『{mangaDetail.title}』的所有单话</h2>
            <div className="pagination-wrapper">
              <span className="pagination-label">Go to</span>
              <input
                type="number"
                className="pagination-input"
                value={chapterPage}
                onChange={(e) => setChapterPage(Number(e.target.value))}
                min={1}
              />
              <span className="pagination-label">Total {totalChapters}</span>
              <select
                className="pagination-select"
                value={pageSize}
                onChange={(e) => setPageSize(Number(e.target.value))}
              >
                <option value={10}>10/page</option>
                <option value={20}>20/page</option>
                <option value={50}>50/page</option>
              </select>
              <div className="pagination-nav">
                <button
                  className="pagination-btn"
                  onClick={() => handlePageChange(Math.max(1, chapterPage - 1), 'chapter')}
                  disabled={chapterPage === 1}
                >
                  ‹
                </button>
                {renderPagination(chapterPage, Math.ceil(totalChapters / pageSize), 'chapter')}
                <button
                  className="pagination-btn"
                  onClick={() => handlePageChange(chapterPage + 1, 'chapter')}
                  disabled={chapterPage >= Math.ceil(totalChapters / pageSize)}
                >
                  ›
                </button>
              </div>
            </div>
          </div>

          {totalChapters > 0 ? (
            <div className="chapters-grid">
              {chapters.map((chapter) => (
                <div
                  key={chapter.id}
                  className={`chapter-item ${selectedChapter === chapter.chapterNumber ? 'active' : ''}`}
                  onClick={() => setSelectedChapter(chapter.chapterNumber)}
                  title={`第${formatChapterNumber(chapter.chapterNumber)}话`}
                >
                  {formatChapterNumber(chapter.chapterNumber)}
                </div>
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <div className="empty-icon">
                <EmptyIcon />
              </div>
              <div className="empty-text">暂无章节信息</div>
            </div>
          )}
        </div>

        {/* 特典信息区域 */}
        <div className="bonus-section">
          <div className="section-header">
            <h2 className="section-title">『{mangaDetail.title}』的特典信息</h2>
            {bonus.length > 0 && (
            <div className="pagination-wrapper">
              <span className="pagination-label">Go to</span>
              <input
                type="number"
                className="pagination-input"
                value={bonusPage}
                onChange={(e) => setBonusPage(Number(e.target.value))}
                min={1}
              />
              <span className="pagination-label">Total {bonus.length}</span>
              <select
                className="pagination-select"
                value={pageSize}
                onChange={(e) => setPageSize(Number(e.target.value))}
              >
                <option value={10}>10/page</option>
                <option value={20}>20/page</option>
                <option value={50}>50/page</option>
              </select>
              <div className="pagination-nav">
                <button
                  className="pagination-btn"
                  onClick={() => handlePageChange(Math.max(1, bonusPage - 1), 'bonus')}
                  disabled={bonusPage === 1}
                >
                  ‹
                </button>
                {renderPagination(bonusPage, Math.ceil(bonus.length / pageSize), 'bonus')}
                <button
                  className="pagination-btn"
                  onClick={() => handlePageChange(bonusPage + 1, 'bonus')}
                  disabled={bonusPage >= Math.ceil(bonus.length / pageSize)}
                >
                  ›
                </button>
              </div>
            </div>
            )}
          </div>

          {bonus.length > 0 ? (
            <div className="bonus-list">
              {bonus.map((item) => (
                <div key={item.id} className="bonus-item">
                  <h3 className="bonus-title">{item.title}</h3>
                  <p className="bonus-content">{item.content}</p>
                  <p className="bonus-date">{item.releaseDate}</p>
                </div>
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <div className="empty-icon">
                <EmptyIcon />
              </div>
              <div className="empty-text">暂无特典信息</div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default MangaDetailPage;
