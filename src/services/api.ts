import axios from 'axios';
import type { ChatTurn, Homework, Provider, ProviderInfo, RegisterInput, SchoolMessage, User } from '../types';

const TOKEN_KEY = 'ssc_token';

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (t: string) => localStorage.setItem(TOKEN_KEY, t),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

export const http = axios.create({ baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api' });

http.interceptors.request.use((cfg) => {
  const t = tokenStore.get();
  if (t) cfg.headers.Authorization = `Bearer ${t}`;
  return cfg;
});

export function errorMessage(err: unknown): string {
  if (axios.isAxiosError(err)) {
    if (!err.response) return 'Cannot reach the server. Is the backend running?';
    return (err.response.data as { message?: string })?.message || 'Something went wrong.';
  }
  return 'Something went wrong.';
}

interface AuthResult { token: string; user: User }

export const authApi = {
  login: (email: string, password: string) => http.post<AuthResult>('api/auth/login', { email, password }).then((r) => r.data),
  register: (input: RegisterInput) => http.post<AuthResult>('api/auth/register', input).then((r) => r.data),
  me: () => http.get<{ user: User }>('api/auth/me').then((r) => r.data.user),
};

export const homeworkApi = {
  list: () => http.get<Homework[]>('/homework').then((r) => r.data),
  create: (b: { title: string; subject: string; description: string; grade: string; dueDate: string; allowStudentComplete: boolean }) =>
    http.post<Homework>('/homework', b).then((r) => r.data),
  remove: (id: string) => http.delete(`/homework/${id}`),
  setStatus: (id: string, status: 'done' | 'pending') => http.patch(`/homework/${id}/status`, { status }),
};

export const messageApi = {
  list: () => http.get<SchoolMessage[]>('/messages').then((r) => r.data),
  audience: (grade: string) => http.get<{ parents: number; students: number }>('/messages/audience', { params: { grade } }).then((r) => r.data),
  send: (b: { subject: string; body: string; grade: string; includeStudents: boolean; aiAssisted: boolean }) =>
    http.post<SchoolMessage>('/messages', b).then((r) => r.data),
};

export const aiApi = {
  providers: () => http.get<ProviderInfo>('/ai/providers').then((r) => r.data),
  chat: (provider: Provider, question: string, history: ChatTurn[]) =>
    http.post<{ text: string }>('/ai/chat', { provider, question, history }).then((r) => r.data.text),
  rewrite: (provider: Provider, draft: string, tone: 'friendly' | 'formal' | 'concise') =>
    http.post<{ text: string }>('/ai/rewrite', { provider, draft, tone }).then((r) => r.data.text),
  summarize: (provider: Provider) => http.post<{ text: string }>('/ai/summarize-homework', { provider }).then((r) => r.data.text),
};
