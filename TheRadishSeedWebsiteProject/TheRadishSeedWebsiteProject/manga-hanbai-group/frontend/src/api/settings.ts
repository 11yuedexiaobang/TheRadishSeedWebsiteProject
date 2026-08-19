import api from './index';

export interface PublicSettings {
  siteName: string;
  siteDescription: string;
  joinQrImageUrl: string;
}

export const getPublicSettings = async (): Promise<PublicSettings> => {
  const response = await api.get('/settings/public');
  return response.data;
};

export const updateSettings = async (data: Partial<PublicSettings>): Promise<PublicSettings> => {
  const response = await api.put('/settings', data);
  return response.data;
};
