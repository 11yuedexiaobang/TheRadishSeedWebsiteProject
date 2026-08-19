import React, { useState, useEffect } from 'react';
import { generateInviteCodes, getInviteCodes, deleteInviteCode, InviteCode } from '../api/inviteCodes';
import { toast } from '../services/toast';

const InviteCodeGenerator: React.FC = () => {
  const [count, setCount] = useState(5);
  const [isGenerating, setIsGenerating] = useState(false);
  const [inviteCodes, setInviteCodes] = useState<InviteCode[]>([]);

  const loadCodes = async () => {
    try {
      const result = await getInviteCodes(1, 100);
      setInviteCodes(result.data);
    } catch (error) {
      toast.error('加载邀请码列表失败');
    }
  };

  useEffect(() => {
    loadCodes();
  }, []);

  // 生成邀请码（走后端）
  const handleGenerate = async () => {
    setIsGenerating(true);
    try {
      const result = await generateInviteCodes(count);
      toast.success(`成功生成 ${result.codes.length} 个邀请码`);
      await loadCodes();
    } catch (error: any) {
      toast.error(error.response?.data?.message || '生成失败');
    } finally {
      setIsGenerating(false);
    }
  };

  // 删除邀请码
  const handleDelete = async (id: string) => {
    try {
      await deleteInviteCode(id);
      toast.success('已删除');
      await loadCodes();
    } catch (error: any) {
      toast.error(error.response?.data?.message || '删除失败');
    }
  };

  // 导出 CSV
  const handleExport = () => {
    if (inviteCodes.length === 0) {
      toast.info('没有可导出的邀请码');
      return;
    }

    const csvContent = [
      ['Code', 'Created At', 'Expires At', 'Status', 'Used By'],
      ...inviteCodes.map((code) => [
        code.code,
        new Date(code.createdAt).toLocaleString(),
        code.expiresAt ? new Date(code.expiresAt).toLocaleString() : '永久',
        code.isUsed ? '已使用' : '未使用',
        code.usedByUser?.username || '',
      ]),
    ]
      .map((row) => row.join(','))
      .join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `invite-codes-${Date.now()}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const formatDate = (d?: string) => (d ? new Date(d).toLocaleString() : '-');

  return (
    <div className="invite-code-generator">
      <div className="invite-code-header">
        <h2 className="invite-code-title">邀请码生成器</h2>
      </div>

      <div className="invite-code-form">
        <div className="invite-code-form-group">
          <label className="invite-code-form-label" htmlFor="code-count">
            生成数量
          </label>
          <input
            id="code-count"
            type="number"
            name="count"
            min="1"
            max="100"
            value={count}
            onChange={(e) => setCount(Math.min(100, Math.max(1, parseInt(e.target.value) || 1)))}
            className="invite-code-form-input"
          />
        </div>
      </div>

      <div className="invite-code-actions">
        <button
          className="invite-code-button invite-code-generate-button"
          onClick={handleGenerate}
          disabled={isGenerating}
        >
          {isGenerating ? '生成中...' : '生成邀请码'}
        </button>
        <button
          className="invite-code-button invite-code-export-button"
          onClick={handleExport}
          disabled={inviteCodes.length === 0}
        >
          导出CSV
        </button>
      </div>

      {inviteCodes.length > 0 && (
        <div className="invite-code-list">
          <div className="invite-code-list-header">
            <h3 className="invite-code-list-title">
              邀请码列表 ({inviteCodes.length})
            </h3>
          </div>

          <table className="invite-code-table">
            <thead>
              <tr>
                <th>邀请码</th>
                <th>创建时间</th>
                <th>过期时间</th>
                <th>状态</th>
                <th>使用者</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              {inviteCodes.map((code) => (
                <tr key={code.id}>
                  <td>{code.code}</td>
                  <td>{formatDate(code.createdAt)}</td>
                  <td>{formatDate(code.expiresAt)}</td>
                  <td>
                    <span className={`invite-code-status ${code.isUsed ? 'used' : 'unused'}`}>
                      {code.isUsed ? '已使用' : '未使用'}
                    </span>
                  </td>
                  <td>{code.usedByUser?.username || '-'}</td>
                  <td>
                    <button
                      className="invite-code-button invite-code-delete-button"
                      onClick={() => handleDelete(code.id)}
                      disabled={code.isUsed}
                      title={code.isUsed ? '已使用的邀请码不可删除' : '删除'}
                    >
                      删除
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default InviteCodeGenerator;
