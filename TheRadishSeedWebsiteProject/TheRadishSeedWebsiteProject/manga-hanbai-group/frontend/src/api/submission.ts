import api from './index';

interface Submission {
  id: string;
  userId: string;
  user: {
    id: string;
    username: string;
    name?: string;
  };
  projectId: string;
  project: {
    id: string;
    name: string;
  };
  type: string;
  chapter: number;
  content?: string;
  files: string[];
  status: string;
  feedback?: string;
  createdAt: string;
  updatedAt: string;
}

interface CreateSubmissionDto {
  projectId: string;
  type: string;
  chapter: number;
  content?: string;
  files: string[];
}

interface UpdateSubmissionDto {
  status?: string;
  feedback?: string;
}

interface Paged<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export type { Submission, CreateSubmissionDto, UpdateSubmissionDto, Paged };

export const getSubmissions = async (page: number = 1, limit: number = 10, status?: string): Promise<Paged<Submission>> => {
  const response = await api.get('/submissions', { params: { page, limit, status } });
  return response.data;
};

export const getSubmissionById = async (id: string): Promise<Submission> => {
  const response = await api.get(`/submissions/${id}`);
  return response.data;
};

export const createSubmission = async (submission: CreateSubmissionDto): Promise<Submission> => {
  const response = await api.post('/submissions', submission);
  return response.data;
};

export const updateSubmission = async (id: string, submission: UpdateSubmissionDto): Promise<Submission> => {
  const response = await api.put(`/submissions/${id}`, submission);
  return response.data;
};

export const deleteSubmission = async (id: string): Promise<void> => {
  await api.delete(`/submissions/${id}`);
};
