export interface JournalMessage {
  id: string;
  role: 'user' | 'model';
  content: string;
  timestamp: number;
  mode?: 'reflect' | 'summarize' | 'brainstorm' | 'deepen' | 'chat';
}

export interface JournalEntry {
  id: string;
  userId: string;
  title: string;
  summary: string;
  mood?: string;
  tags: string[];
  createdAt: number;
  updatedAt: number;
  messages: JournalMessage[];
}

export interface UserProfile {
  uid: string;
  email: string | null;
  displayName: string | null;
  photoURL: string | null;
  createdAt: number;
}

export interface GeminiResponsePayload {
  reply: string;
  summary?: string;
  suggestedFollowUps?: string[];
  modelUsed?: string;
}

export type ReflectionMode = 'reflect' | 'summarize' | 'brainstorm' | 'deepen' | 'chat';
