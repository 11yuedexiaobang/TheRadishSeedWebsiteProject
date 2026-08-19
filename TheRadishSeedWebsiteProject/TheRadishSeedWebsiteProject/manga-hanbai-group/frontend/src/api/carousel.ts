import api from './index';

export interface CarouselItem {
  id: string;
  title?: string;
  imageUrl: string;
  linkUrl?: string;
  sortOrder: number;
  isActive: boolean;
  createdAt: string;
}

export const getCarouselItems = async (): Promise<CarouselItem[]> => {
  const response = await api.get('/carousel/items');
  return response.data;
};

export const createCarouselItem = async (data: { title?: string; imageUrl: string; linkUrl?: string; sortOrder?: number }): Promise<CarouselItem> => {
  const response = await api.post('/carousel/items', data);
  return response.data;
};

export const updateCarouselItem = async (id: string, data: { title?: string; imageUrl?: string; linkUrl?: string; sortOrder?: number; isActive?: boolean }): Promise<CarouselItem> => {
  const response = await api.put(`/carousel/items/${id}`, data);
  return response.data;
};

export const deleteCarouselItem = async (id: string): Promise<void> => {
  await api.delete(`/carousel/items/${id}`);
};
