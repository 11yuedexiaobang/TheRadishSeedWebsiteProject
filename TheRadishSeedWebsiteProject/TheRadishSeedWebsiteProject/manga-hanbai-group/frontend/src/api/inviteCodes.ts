import api from './index';

export interface InviteCode {
  id: string;
  code: string;
  isUsed: boolean;
  usedByUserId?: string;
  usedByUser?: { id: string; username: string };
  usedAt?: string;
  expiresAt?: string;
  createdAt: string;
}

export interface Paged<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export const generateInviteCodes = async (count: number = 1): Promise<{ codes: string[]; count: number }> => {
  const response = await api.post('/invite-codes', { count });
  return response.data;
};

export const getInviteCodes = async (page: number = 1, limit: number = 20): Promise<Paged<InviteCode>> => {
  const response = await api.get('/invite-codes', { params: { page, limit } });
  return response.data;
};

export const deleteInviteCode = async (id: string): Promise<void> => {
  await api.delete(`/invite-codes/${id}`);
};

export const validateInviteCode = async (code: string): Promise<{ valid: boolean; message: string }> => {
  const response = await api.post('/invite-codes/validate', { code });
  return response.data;
};
