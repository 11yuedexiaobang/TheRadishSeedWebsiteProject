import api from './index';

export interface Project {
  id: string;
  name: string;
  description: string;
  status: string;
  managerId: string;
  manager: {
    id: string;
    username: string;
    name?: string;
  };
  mangas: Array<{
    id: string;
    title: string;
    status: string;
    chapters: number;
  }>;
  createdAt: string;
  updatedAt: string;
}

interface CreateProjectDto {
  name: string;
  description?: string;
  managerId: string;
}

interface UpdateProjectDto {
  name?: string;
  description?: string;
  status?: string;
}

export const getProjects = async (page: number = 1, limit: number = 10): Promise<Project[]> => {
  const response = await api.get('/projects', { params: { page, limit } });
  return response.data.data;
};

export const getProjectById = async (id: string): Promise<Project> => {
  const response = await api.get(`/projects/${id}`);
  return response.data;
};

export const createProject = async (project: CreateProjectDto): Promise<Project> => {
  const response = await api.post('/projects', project);
  return response.data;
};

export const updateProject = async (id: string, project: UpdateProjectDto): Promise<Project> => {
  const response = await api.put(`/projects/${id}`, project);
  return response.data;
};

export const deleteProject = async (id: string): Promise<void> => {
  await api.delete(`/projects/${id}`);
};
