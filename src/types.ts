export type TaskCategory = string;

export const DEFAULT_CATEGORIES: string[] = [];

export const OWNER_EMAIL = 'ankitadutta7706@gmail.com';

export type NavTab = 'DASHBOARD' | 'DAILY PLAN' | 'ANALYTICS' | 'POMODORO' | 'HISTORY' | 'ACCOUNT';

export type DistractionCategory =
  | 'Social Media'
  | 'Phone'
  | 'Unplanned Browsing'
  | 'Procrastination'
  | 'Noise'
  | 'Personal Work'
  | 'Other';

export interface StudyTask {
  id: string;
  day: number; // 1..30 for Month 1, 31..60 for Month 2, etc.
  title: string;
  category: TaskCategory;
  plannedMinutes: number;
  actualMinutes: number;
  completed: boolean;
  notes: string;
  isCustom?: boolean;
}

export interface TimetableBlock {
  id: string;
  timeRange: string;
  startMinutes: number; // minutes from midnight
  endMinutes: number;
  label: string;
  category?: TaskCategory;
  isBreak?: boolean;
}

export interface DailyReflection {
  day: number;
  accomplished: string;
  struggled: string;
  improve: string;
}

export interface DistractionEntry {
  id: string;
  day: number;
  name: string;
  category: DistractionCategory;
  timeEncountered: string; // HH:MM
  durationMinutes: number;
  description: string;
  createdAt: string;
}

export interface PomodoroSession {
  id: string;
  day: number;
  category: TaskCategory;
  taskTitle?: string;
  durationMinutes: number;
  completedAt: string;
}

export interface MilestoneItem {
  id: string;
  byDay: number;
  category: TaskCategory;
  text: string;
  completed: boolean;
}

export interface AppState {
  planStartDate: string; // YYYY-MM-DD
  selectedDay: number; // 1..N (30 days per month)
  currentMonth: number; // 1, 2, 3...
  examMode: boolean;
  customCategories: string[];
  customScheduleBlocks: TimetableBlock[];
  tasksByDay: Record<number, StudyTask[]>;
  scheduleDoneByDay: Record<number, Record<string, boolean>>;
  reflectionsByDay: Record<number, DailyReflection>;
  distractions: DistractionEntry[];
  pomodoroSessions: PomodoroSession[];
  milestones: MilestoneItem[];
}
