import api from './index';

export interface UploadedFile {
  url: string;
  filename: string;
  originalName?: string;
  size: number;
}

export const uploadFiles = async (files: File[]): Promise<UploadedFile[]> => {
  const formData = new FormData();
  files.forEach((file) => formData.append('files', file));
  const response = await api.post('/upload/files', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return response.data.files;
};

export const uploadImage = async (file: File): Promise<UploadedFile> => {
  const formData = new FormData();
  formData.append('image', file);
  const response = await api.post('/upload/image', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return response.data;
};
