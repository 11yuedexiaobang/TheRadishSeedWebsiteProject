import api from './index';

interface Application {
  id: string;
  userId: string;
  user: {
    id: string;
    username: string;
    name?: string;
    avatar?: string;
  };
  projectId: string;
  project: {
    id: string;
    name: string;
  };
  skills: string[];
  experience: string;
  status: string;
  createdAt: string;
  updatedAt: string;
}

interface CreateApplicationDto {
  projectId: string;
  skills: string[];
  experience?: string;
}

interface UpdateApplicationDto {
  status: string;
}

interface Paged<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export type { Application, CreateApplicationDto, UpdateApplicationDto, Paged };

export const getApplications = async (page: number = 1, limit: number = 10, status?: string): Promise<Paged<Application>> => {
  const response = await api.get('/applications', { params: { page, limit, status } });
  return response.data;
};

export const getApplicationById = async (id: string): Promise<Application> => {
  const response = await api.get(`/applications/${id}`);
  return response.data;
};

export const createApplication = async (application: CreateApplicationDto): Promise<Application> => {
  const response = await api.post('/applications', application);
  return response.data;
};

export const updateApplication = async (id: string, application: UpdateApplicationDto): Promise<Application> => {
  const response = await api.put(`/applications/${id}`, application);
  return response.data;
};

export const deleteApplication = async (id: string): Promise<void> => {
  await api.delete(`/applications/${id}`);
};
