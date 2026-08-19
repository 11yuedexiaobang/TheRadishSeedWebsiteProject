import React, { useState, useEffect, useCallback } from 'react';
import { getCarouselItems } from '../api/carousel';

interface CarouselItem {
  id: string | number;
  imageUrl: string;
  fileName?: string;
  fileType?: string;
  fileSize?: number;
  uploadTime?: string;
}

interface CarouselProps {
  items?: CarouselItem[];
  autoPlayInterval?: number;
}

const defaultItems: CarouselItem[] = [
  {
    id: 1,
    imageUrl: 'https://picsum.photos/seed/carousel1/1200/400',
    fileName: 'default-1.jpg',
    fileType: 'image/jpeg'
  },
  {
    id: 2,
    imageUrl: 'https://picsum.photos/seed/carousel2/1200/400',
    fileName: 'default-2.jpg',
    fileType: 'image/jpeg'
  },
  {
    id: 3,
    imageUrl: 'https://picsum.photos/seed/carousel3/1200/400',
    fileName: 'default-3.jpg',
    fileType: 'image/jpeg'
  },
  {
    id: 4,
    imageUrl: 'https://picsum.photos/seed/carousel4/1200/400',
    fileName: 'default-4.jpg',
    fileType: 'image/jpeg'
  }
];

const Carousel: React.FC<CarouselProps> = ({ 
  items: propsItems,
  autoPlayInterval = 5000 
}) => {
  const [items, setItems] = useState<CarouselItem[]>(propsItems || defaultItems);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isAutoPlaying, setIsAutoPlaying] = useState(true);
  const [imageErrors, setImageErrors] = useState<Set<string | number>>(new Set());

  useEffect(() => {
    if (propsItems) {
      setItems(propsItems);
      return;
    }

    const loadFromStorage = () => {
      const CAROUSEL_STORAGE_KEY = 'carouselItems';
      try {
        const storedItems = localStorage.getItem(CAROUSEL_STORAGE_KEY);
        if (storedItems) {
          setItems(JSON.parse(storedItems));
        }
      } catch (err) {
        console.error('加载本地轮播图失败:', err);
      }
    };

    // 优先从后端获取轮播图，失败时回退本地存储
    getCarouselItems()
      .then((list) => {
        if (list && list.length > 0) {
          setItems(list.map((item) => ({
            id: item.id,
            imageUrl: item.imageUrl,
            fileName: item.title || '轮播图',
          })));
          setImageErrors(new Set());
        } else {
          loadFromStorage();
        }
      })
      .catch(() => loadFromStorage());
  }, [propsItems]);

  // 监听localStorage变化和自定义事件
  useEffect(() => {
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'carouselItems') {
        try {
          if (e.newValue) {
            const parsedItems = JSON.parse(e.newValue);
            console.log('Carousel items updated from storage event:', parsedItems.length, 'items');
            setItems(parsedItems);
            setImageErrors(new Set());
          }
        } catch (err) {
          console.error('处理存储事件失败:', err);
        }
      }
    };

    const handleCarouselUpdate = (e: CustomEvent<{ items: CarouselItem[] }>) => {
      console.log('Carousel items updated from custom event:', e.detail.items.length, 'items');
      setItems(e.detail.items);
      setImageErrors(new Set());
    };

    window.addEventListener('storage', handleStorageChange);
    window.addEventListener('carouselUpdated', handleCarouselUpdate as EventListener);
    
    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('carouselUpdated', handleCarouselUpdate as EventListener);
    };
  }, []);

  const goToNext = useCallback(() => {
    setCurrentIndex((prevIndex) => 
      prevIndex === items.length - 1 ? 0 : prevIndex + 1
    );
  }, [items.length]);

  const goToPrev = useCallback(() => {
    setCurrentIndex((prevIndex) => 
      prevIndex === 0 ? items.length - 1 : prevIndex - 1
    );
  }, [items.length]);

  const goToSlide = (index: number) => {
    setCurrentIndex(index);
  };

  useEffect(() => {
    if (!isAutoPlaying) return;
    
    const interval = setInterval(goToNext, autoPlayInterval);
    return () => clearInterval(interval);
  }, [isAutoPlaying, autoPlayInterval, goToNext]);

  const handleMouseEnter = () => setIsAutoPlaying(false);
  const handleMouseLeave = () => setIsAutoPlaying(true);

  const handleImageError = (itemId: string | number) => {
    console.error('Failed to load image:', itemId);
    setImageErrors(prev => new Set(prev).add(itemId));
  };

  const handleImageLoad = (itemId: string | number) => {
    setImageErrors(prev => {
      const newSet = new Set(prev);
      newSet.delete(itemId);
      return newSet;
    });
  };

  return (
    <div 
      className="carousel"
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      <div className="carousel-container">
        <div 
          className="carousel-track"
          style={{ transform: `translateX(-${currentIndex * 100}%)` }}
        >
          {items.map((item) => (
            <div key={item.id} className="carousel-slide">
              <img 
                src={item.imageUrl} 
                alt={item.fileName || `轮播图 ${item.id}`}
                className="carousel-image"
                onLoad={() => handleImageLoad(item.id)}
                onError={() => handleImageError(item.id)}
                style={{
                  opacity: imageErrors.has(item.id) ? 0.3 : 1,
                  transition: 'opacity 0.3s ease'
                }}
              />
              {imageErrors.has(item.id) && (
                <div className="carousel-error-overlay">
                  <span>图片加载失败</span>
                </div>
              )}
            </div>
          ))}
        </div>

        <button 
          className="carousel-arrow carousel-arrow-left"
          onClick={goToPrev}
          aria-label="上一张"
        >
          ‹
        </button>
        <button 
          className="carousel-arrow carousel-arrow-right"
          onClick={goToNext}
          aria-label="下一张"
        >
          ›
        </button>

        <div className="carousel-indicators">
          {items.map((_, index) => (
            <button
              key={index}
              className={`carousel-indicator ${index === currentIndex ? 'active' : ''}`}
              onClick={() => goToSlide(index)}
              aria-label={`跳转到第 ${index + 1} 张`}
            />
          ))}
        </div>
      </div>
    </div>
  );
};

export default Carousel;