import React, { useState, useEffect, useRef } from 'react';
import {
  getCarouselItems,
  createCarouselItem,
  updateCarouselItem,
  deleteCarouselItem,
} from '../api/carousel';
import { uploadImage } from '../api/upload';
import { toast } from '../services/toast';

interface CarouselItem {
  id: string | number;
  imageUrl: string;
  fileName?: string;
  fileType?: string;
  fileSize?: number;
  uploadTime?: string;
}

interface UploadValidationResult {
  isValid: boolean;
  error?: string;
}

const CarouselManager: React.FC = () => {
  const [carouselItems, setCarouselItems] = useState<CarouselItem[]>([]);
  const [newImageUrl, setNewImageUrl] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string>('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const CAROUSEL_STORAGE_KEY = 'carouselItems';
  const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB
  const ALLOWED_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp', 'image/bmp'];

  useEffect(() => {
    loadCarouselItems();
  }, []);

  // 清理预览URL
  useEffect(() => {
    return () => {
      if (previewUrl && previewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const loadCarouselItems = async () => {
    try {
      const list = await getCarouselItems();
      if (list && list.length > 0) {
        setCarouselItems(list.map((item) => ({
          id: item.id,
          imageUrl: item.imageUrl,
          fileName: item.title || '轮播图',
          uploadTime: item.createdAt,
        })));
        return;
      }
      // 后端无数据时回退本地存储
      const storedItems = localStorage.getItem(CAROUSEL_STORAGE_KEY);
      if (storedItems) {
        setCarouselItems(JSON.parse(storedItems));
      }
    } catch (err) {
      console.error('加载轮播图失败:', err);
      setError('加载轮播图失败');
    }
  };

  const saveCarouselItems = (items: CarouselItem[]) => {
    try {
      localStorage.setItem(CAROUSEL_STORAGE_KEY, JSON.stringify(items));
      window.dispatchEvent(new CustomEvent('carouselUpdated', {
        detail: { items }
      }));
    } catch (err) {
      console.error('保存轮播图失败:', err);
    }
  };

  // 验证文件
  const validateFile = (file: File): UploadValidationResult => {
    // 检查文件类型
    if (!ALLOWED_TYPES.includes(file.type)) {
      return {
        isValid: false,
        error: `不支持的文件格式: ${file.type}。请上传 JPEG、PNG、GIF、WebP 或 BMP 格式的图片。`
      };
    }

    // 检查文件大小
    if (file.size > MAX_FILE_SIZE) {
      return {
        isValid: false,
        error: `文件过大: ${(file.size / 1024 / 1024).toFixed(2)}MB。最大允许 ${MAX_FILE_SIZE / 1024 / 1024}MB。`
      };
    }

    return { isValid: true };
  };

  const handleAddImage = async () => {
    // 优先处理本地文件上传
    if (selectedFile) {
      await handleAddLocalImage();
      return;
    }

    // 处理URL输入
    if (!newImageUrl.trim()) {
      setError('请输入图片URL或选择本地图片文件');
      return;
    }

    // 验证URL格式
    try {
      new URL(newImageUrl.trim());
    } catch {
      setError('请输入有效的图片URL');
      return;
    }

    setIsLoading(true);
    setError('');

    try {
      // 预加载图片验证URL有效性
      const img = new Image();
      img.onload = async () => {
        try {
          const created = await createCarouselItem({ imageUrl: newImageUrl.trim() });
          const newItem: CarouselItem = {
            id: created.id,
            imageUrl: created.imageUrl,
            fileName: created.title || 'url-image',
            uploadTime: created.createdAt
          };

          const updatedItems = [...carouselItems, newItem];
          setCarouselItems(updatedItems);
          saveCarouselItems(updatedItems);
          setNewImageUrl('');
          setSuccess('图片添加成功');
          setError('');

          setTimeout(() => setSuccess(''), 3000);
        } catch (err) {
          toast.error('保存轮播图到后端失败');
        } finally {
          setIsLoading(false);
        }
      };
      
      img.onerror = () => {
        setError('无法加载该图片URL，请检查链接是否有效');
        setIsLoading(false);
      };
      
      img.src = newImageUrl.trim();
    } catch (err) {
      setError('添加图片失败，请稍后重试');
      setIsLoading(false);
    }
  };

  // 处理本地图片添加
  const handleAddLocalImage = async () => {
    if (!selectedFile) {
      setError('请先选择图片文件');
      return;
    }

    setIsLoading(true);
    setError('');

    try {
      // 上传到后端并创建轮播图
      const uploaded = await uploadImage(selectedFile);
      const created = await createCarouselItem({ imageUrl: uploaded.url });

      const newItem: CarouselItem = {
        id: created.id,
        imageUrl: created.imageUrl,
        fileName: selectedFile.name,
        fileType: selectedFile.type,
        fileSize: selectedFile.size,
        uploadTime: created.createdAt
      };

      const updatedItems = [...carouselItems, newItem];
      setCarouselItems(updatedItems);
      saveCarouselItems(updatedItems);
      
      // 清理状态
      setSelectedFile(null);
      if (previewUrl && previewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(previewUrl);
      }
      setPreviewUrl('');
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
      
      setSuccess(`图片 "${selectedFile.name}" 添加成功`);
      setError('');

      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      console.error('添加本地图片失败:', err);
      setError(err instanceof Error ? err.message : '添加图片失败，请稍后重试');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeleteImage = async (id: string | number) => {
    if (carouselItems.length <= 1) {
      setError('至少需要保留一张轮播图');
      return;
    }

    try {
      await deleteCarouselItem(String(id));
      const itemToDelete = carouselItems.find(item => item.id === id);

      const updatedItems = carouselItems.filter(item => item.id !== id);
      setCarouselItems(updatedItems);
      saveCarouselItems(updatedItems);

      if (itemToDelete?.imageUrl.startsWith('blob:')) {
        URL.revokeObjectURL(itemToDelete.imageUrl);
      }

      setSuccess('图片删除成功');
      setError('');

      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      toast.error('删除失败，请重试');
    }
  };

  const handleUpdateImage = async (id: string | number, newUrl: string) => {
    if (!newUrl.trim()) {
      setError('请输入图片URL');
      return;
    }

    try {
      await updateCarouselItem(String(id), { imageUrl: newUrl.trim() });
      const updatedItems = carouselItems.map(item =>
        item.id === id ? { ...item, imageUrl: newUrl.trim() } : item
      );
      setCarouselItems(updatedItems);
      saveCarouselItems(updatedItems);
      setSuccess('图片更新成功');
      setError('');

      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      toast.error('更新失败，请重试');
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // 验证文件
    const validation = validateFile(file);
    if (!validation.isValid) {
      setError(validation.error || '文件验证失败');
      setSelectedFile(null);
      if (previewUrl && previewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(previewUrl);
      }
      setPreviewUrl('');
      return;
    }

    // 清理之前的预览URL
    if (previewUrl && previewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(previewUrl);
    }

    // 创建预览URL
    const objectUrl = URL.createObjectURL(file);
    setPreviewUrl(objectUrl);
    setSelectedFile(file);
    setError('');
    setSuccess(`已选择文件: ${file.name} (${(file.size / 1024).toFixed(2)} KB)`);
    
    setTimeout(() => setSuccess(''), 5000);
  };

  const clearFileSelection = () => {
    setSelectedFile(null);
    if (previewUrl && previewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(previewUrl);
    }
    setPreviewUrl('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
    setError('');
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <div className="carousel-manager">
      <h2>轮播图管理</h2>
      
      {error && (
        <div className="admin-error-message">
          {error}
        </div>
      )}
      
      {success && (
        <div className="admin-success-message">
          {success}
        </div>
      )}

      <div className="carousel-upload-section">
        <h3>添加轮播图</h3>
        <div className="carousel-upload-form">
          {/* 本地文件上传区域 */}
          <div className="form-group">
            <label htmlFor="image-upload">
              上传本地图片
              <span className="file-requirements">
                (支持: JPEG, PNG, GIF, WebP, BMP; 最大: 10MB)
              </span>
            </label>
            <input
              type="file"
              id="image-upload"
              ref={fileInputRef}
              accept="image/jpeg,image/jpg,image/png,image/gif,image/webp,image/bmp"
              onChange={handleFileSelect}
              className="form-input file-input"
              disabled={isLoading}
            />
            
            {/* 文件预览 */}
            {selectedFile && (
              <div className="file-preview">
                <div className="preview-image-container">
                  <img 
                    src={previewUrl} 
                    alt="预览" 
                    className="preview-image"
                  />
                </div>
                <div className="file-info">
                  <p className="file-name">{selectedFile.name}</p>
                  <p className="file-details">
                    类型: {selectedFile.type} | 大小: {formatFileSize(selectedFile.size)}
                  </p>
                  <button 
                    type="button"
                    className="clear-file-btn"
                    onClick={clearFileSelection}
                    disabled={isLoading}
                  >
                    清除选择
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* 分隔线 */}
          <div className="divider">
            <span>或</span>
          </div>

          {/* URL输入区域 */}
          <div className="form-group">
            <label htmlFor="image-url">图片URL</label>
            <input
              type="text"
              id="image-url"
              value={newImageUrl}
              onChange={(e) => setNewImageUrl(e.target.value)}
              placeholder="请输入图片URL"
              className="form-input"
              disabled={isLoading || !!selectedFile}
            />
          </div>

          <button
            className="admin-btn admin-btn-primary"
            onClick={handleAddImage}
            disabled={(!newImageUrl.trim() && !selectedFile) || isLoading}
          >
            {isLoading ? '处理中...' : '添加图片'}
          </button>
        </div>
      </div>

      <div className="carousel-list-section">
        <h3>轮播图列表 ({carouselItems.length}张)</h3>
        {carouselItems.length === 0 ? (
          <div className="admin-empty-state">
            <div className="admin-empty-icon">🖼️</div>
            <p>暂无轮播图，请添加</p>
          </div>
        ) : (
          <div className="carousel-grid">
            {carouselItems.map((item, index) => (
              <div key={item.id} className="carousel-item">
                <div className="carousel-item-header">
                  <span className="item-number">#{index + 1}</span>
                  {item.fileName && (
                    <span className="file-name-badge" title={item.fileName}>
                      {item.fileName.length > 20 
                        ? item.fileName.substring(0, 20) + '...' 
                        : item.fileName}
                    </span>
                  )}
                </div>
                <div className="carousel-item-image">
                  <img 
                    src={item.imageUrl} 
                    alt={`轮播图 ${index + 1}`}
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = 'https://via.placeholder.com/300x200?text=图片加载失败';
                    }}
                  />
                </div>
                <div className="carousel-item-info">
                  {item.fileType && (
                    <p className="item-type">类型: {item.fileType}</p>
                  )}
                  {item.fileSize && (
                    <p className="item-size">大小: {formatFileSize(item.fileSize)}</p>
                  )}
                  {item.uploadTime && (
                    <p className="item-time">
                      上传: {new Date(item.uploadTime).toLocaleString()}
                    </p>
                  )}
                </div>
                <div className="carousel-item-actions">
                  <input
                    type="text"
                    defaultValue={item.imageUrl}
                    onChange={(e) => handleUpdateImage(item.id, e.target.value)}
                    className="form-input image-url-input"
                    placeholder="图片URL"
                  />
                  <button
                    className="admin-btn admin-btn-danger"
                    onClick={() => handleDeleteImage(item.id)}
                  >
                    删除
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default CarouselManager;