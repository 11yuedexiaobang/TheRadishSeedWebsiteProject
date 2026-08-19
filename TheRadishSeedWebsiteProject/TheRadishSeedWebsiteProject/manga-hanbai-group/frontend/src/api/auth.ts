import api from './index';

interface RegisterCredentials {
  username: string;
  email: string;
  password: string;
  inviteCode?: string;
}

interface RegisterResponse {
  user: {
    id: string;
    username: string;
    email: string;
    role: string;
    isVerified: boolean;
  };
  message?: string;
}

export const register = async (credentials: RegisterCredentials): Promise<RegisterResponse> => {
  const response = await api.post('/auth/register', credentials);
  return response.data;
};

export const verifyEmail = async (code: string): Promise<{ message: string }> => {
  const response = await api.post('/auth/verify-email', { code });
  return response.data;
};

export const resendVerification = async (email: string): Promise<{ message: string }> => {
  const response = await api.post('/auth/resend-verification', { email });
  return response.data;
};

export const forgotPassword = async (email: string): Promise<{ message: string }> => {
  const response = await api.post('/auth/forgot-password', { email });
  return response.data;
};

export const resetPassword = async (
  token: string,
  newPassword: string,
): Promise<{ message: string }> => {
  const response = await api.post('/auth/reset-password', { token, newPassword });
  return response.data;
};
