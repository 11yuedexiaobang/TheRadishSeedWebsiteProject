import api from './index';

export interface Manga {
  id: string;
  title: string;
  originalTitle?: string;
  author?: string;
  artist?: string;
  genre: string;
  status: string;
  projectId: string;
  chapters: number;
  volume: number;
  coverImage?: string;
  synopsis?: string;
  originalUrl?: string;
  magazine?: string;
  length?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Paged<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface Chapter {
  id: string;
  chapterNumber: number;
  title?: string;
  releaseDate?: string;
}

export interface Bonus {
  id: string;
  title: string;
  content?: string;
  releaseDate?: string;
}

export interface Member {
  id: string;
  position: string;
  role: string;
  firstContact?: string;
  lastSubmission?: string;
  user: { id: string; username: string; name?: string; avatar?: string };
}

export const getMangas = async (params: {
  page?: number;
  limit?: number;
  search?: string;
  status?: string;
  genre?: string;
} = {}): Promise<Paged<Manga>> => {
  const response = await api.get('/mangas', { params });
  return response.data;
};

// 我负责的漫画（登录用户所属项目下的漫画）
export const getMyMangas = async (page: number = 1, limit: number = 100): Promise<Paged<Manga>> => {
  const response = await api.get('/mangas/mine', { params: { page, limit } });
  return response.data;
};

export const getMangaById = async (id: string | number): Promise<Manga> => {
  const response = await api.get(`/mangas/${id}`);
  return response.data;
};

export const getMangaChapters = async (id: string | number, params: { page?: number; limit?: number } = {}): Promise<Paged<Chapter>> => {
  const response = await api.get(`/mangas/${id}/chapters`, { params });
  return response.data;
};

export const getMangaBonus = async (id: string | number): Promise<Bonus[]> => {
  const response = await api.get(`/mangas/${id}/bonus`);
  return response.data;
};

export const getMangaMembers = async (id: string | number): Promise<Member[]> => {
  const response = await api.get(`/mangas/${id}/members`);
  return response.data;
};

export const createManga = async (data: Partial<Manga>): Promise<Manga> => {
  const response = await api.post('/mangas', data);
  return response.data;
};

export const updateManga = async (id: string, data: Partial<Manga>): Promise<Manga> => {
  const response = await api.put(`/mangas/${id}`, data);
  return response.data;
};

export const deleteManga = async (id: string): Promise<void> => {
  await api.delete(`/mangas/${id}`);
};
