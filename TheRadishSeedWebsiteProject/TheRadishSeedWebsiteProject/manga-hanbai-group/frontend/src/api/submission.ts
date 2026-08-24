import api from './index';

// 五级流水线阶段显示名
export const SUBMISSION_STAGE_LABEL: Record<string, string> = {
  translation: '待校对',
  typesetting: '待嵌字',
  supervision: '待监修',
  admin_review: '待管理员终审',
  approved: '已通过',
  rejected: '已驳回',
};

// 各阶段操作者所需岗位（管理员始终可操作）
export const SUBMISSION_STAGE_ACTOR: Record<string, string> = {
  translation: '校对',
  typesetting: '嵌字',
  supervision: '监修',
  admin_review: '', // 仅管理员
};

export const SUBMISSION_STAGE_ORDER = ['translation', 'typesetting', 'supervision', 'admin_review', 'approved'];

export interface StageHistoryEntry {
  stage: string;
  label?: string;
  action: string;
  actorId: string;
  actorName?: string;
  feedback?: string;
  at: string;
}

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
  stageHistory?: StageHistoryEntry[];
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

interface ReviewSubmissionDto {
  approve: boolean;
  feedback?: string;
}

interface Paged<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export type { Submission, CreateSubmissionDto, UpdateSubmissionDto, ReviewSubmissionDto, Paged };

export const getSubmissions = async (
  page: number = 1,
  limit: number = 10,
  status?: string,
  projectId?: string,
): Promise<Paged<Submission>> => {
  const response = await api.get('/submissions', { params: { page, limit, status, projectId } });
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

// 五级流水线审核：通过 → 下一阶段；驳回 → rejected
export const reviewSubmission = async (id: string, dto: ReviewSubmissionDto): Promise<Submission> => {
  const response = await api.put(`/submissions/${id}/review`, dto);
  return response.data;
};

// 稿件重提：被驳回的稿件由提交人修改后重新进入流水线（历史保留）
export const resubmitSubmission = async (id: string, dto: { content?: string; files?: string[] }): Promise<Submission> => {
  const response = await api.put(`/submissions/${id}/resubmit`, dto);
  return response.data;
};

export const deleteSubmission = async (id: string): Promise<void> => {
  await api.delete(`/submissions/${id}`);
};
