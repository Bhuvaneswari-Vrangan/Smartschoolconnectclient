export type Role = 'student' | 'teacher' | 'parent';

export interface Child { id: string; name: string; grade: string }

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  grade?: string;
  grades: string[];
  children: Child[];
}

export interface Homework {
  id: string;
  title: string;
  subject: string;
  description: string;
  grade: string;
  dueDate: string;
  allowStudentComplete: boolean;
  teacherName?: string;
  status?: 'pending' | 'done'; // student / parent view
  studentId?: string;
  studentName?: string;
  completedCount?: number; // teacher view
}

export interface SchoolMessage {
  id: string;
  subject: string;
  body: string;
  grade: string;
  parentCount: number;
  studentCount: number;
  aiAssisted: boolean;
  createdAt: string;
  fromName?: string;
}

export type Provider = 'gemini' | 'nemotron';
export type ProviderInfo = Record<Provider, { label: string; available: boolean }>;
export interface ChatTurn { role: 'user' | 'assistant'; content: string }

export type RegisterInput =
  | { role: 'student'; name: string; email: string; password: string; grade: string }
  | { role: 'teacher'; name: string; email: string; password: string; grades: string[]; teacherCode?: string }
  | { role: 'parent'; name: string; email: string; password: string; childEmails: string[] };
