import api from './index';

export interface AdminUser {
  id: string;
  username: string;
  email: string;
  role: string;
  createdAt: string;
  updatedAt: string;
}

export const getUsers = async (): Promise<AdminUser[]> => {
  const response = await api.get('/users');
  return response.data;
};

export interface UpdateProfileData {
  name?: string;
  avatar?: string;
}

export const updateProfile = async (data: UpdateProfileData): Promise<any> => {
  const response = await api.put('/users/profile', data);
  return response.data;
};
