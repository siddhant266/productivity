// TypeScript types for the Productivity App

// ─── API Types ────────────────────────────────────────────────────────────────

export interface User {
  id: number;
  name: string; // "User1" or "User2"
  createdAt: string;
}

export type TaskStatus = 'NOT_STARTED' | 'IN_PROGRESS' | 'DONE';

export interface Task {
  id: number;
  entryId: number;
  title: string;
  status: TaskStatus;
  createdAt: string;
  updatedAt: string;
}

export interface Entry {
  id: number;
  date: string; // YYYY-MM-DD
  userId: number;
  hours: number;
  remark: string;
  createdAt: string;
  updatedAt: string;
  user: User;
  tasks: Task[];
}

// ─── API Response Types ───────────────────────────────────────────────────────

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}

// Calendar data: date -> list of user summaries
export type CalendarData = Record<
  string,
  { userId: number; userName: string; hours: number }[]
>;

// ─── Navigation Types ─────────────────────────────────────────────────────────

export type RootStackParamList = {
  Calendar: undefined;
  UserSelection: { date: string };
  UserDetail: { date: string; userId: number; userName: string };
};

// ─── Store Types ──────────────────────────────────────────────────────────────

export interface AppState {
  users: User[];
  calendarData: CalendarData;
  currentEntries: Entry[]; // entries for currently viewed date
  isLoading: boolean;
  error: string | null;

  // Actions
  fetchUsers: () => Promise<void>;
  fetchCalendarData: (month: string) => Promise<void>;
  fetchEntriesByDate: (date: string) => Promise<void>;
  createOrUpdateEntry: (
    date: string,
    userId: number,
    hours: number,
    remark: string
  ) => Promise<Entry | null>;
  createTask: (entryId: number, title: string) => Promise<Task | null>;
  updateTask: (
    taskId: number,
    updates: { title?: string; status?: TaskStatus }
  ) => Promise<Task | null>;
  deleteTask: (taskId: number, entryId: number) => Promise<void>;
  setError: (error: string | null) => void;
}
