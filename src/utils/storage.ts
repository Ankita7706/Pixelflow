import { INITIAL_MILESTONES } from '../data/studyPlan';
import { AppState, DEFAULT_CATEGORIES, StudyTask } from '../types';

const STORAGE_KEY = 'pixelflow_flask_v1_state';

export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getMonthForDay(day: number): number {
  return Math.max(1, Math.ceil(day / 30));
}

export function getDayInMonth(day: number): number {
  return ((day - 1) % 30) + 1;
}

export function getAllCategories(state: AppState): string[] {
  const seen = new Set<string>(DEFAULT_CATEGORIES);
  for (const c of state.customCategories || []) {
    if (c && c.trim()) seen.add(c.trim().toUpperCase());
  }
  return Array.from(seen);
}

export function createDefaultState(): AppState {
  const tasksByDay: Record<number, StudyTask[]> = {};
  for (let d = 1; d <= 30; d++) {
    tasksByDay[d] = [];
  }
  return {
    planStartDate: getTodayISO(),
    selectedDay: 1,
    currentMonth: 1,
    examMode: false,
    customCategories: [],
    tasksByDay,
    scheduleDoneByDay: {},
    reflectionsByDay: {},
    distractions: [],
    pomodoroSessions: [],
    milestones: INITIAL_MILESTONES,
  };
}

export function createFlexibleEmptyState(): AppState {
  const tasksByDay: Record<number, StudyTask[]> = {};
  for (let d = 1; d <= 30; d++) {
    tasksByDay[d] = [];
  }
  return {
    planStartDate: getTodayISO(),
    selectedDay: 1,
    currentMonth: 1,
    examMode: false,
    customCategories: [],
    tasksByDay,
    scheduleDoneByDay: {},
    reflectionsByDay: {},
    distractions: [],
    pomodoroSessions: [],
    milestones: [],
  };
}

export function loadState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultState();
    const parsed = JSON.parse(raw) as Partial<AppState>;
    const def = createDefaultState();
    return {
      planStartDate: parsed.planStartDate || def.planStartDate,
      selectedDay: parsed.selectedDay && parsed.selectedDay >= 1 ? parsed.selectedDay : 1,
      currentMonth: parsed.currentMonth && parsed.currentMonth >= 1 ? parsed.currentMonth : 1,
      examMode: Boolean(parsed.examMode),
      customCategories: Array.isArray(parsed.customCategories) ? parsed.customCategories : [],
      tasksByDay: parsed.tasksByDay ? { ...def.tasksByDay, ...parsed.tasksByDay } : def.tasksByDay,
      scheduleDoneByDay: parsed.scheduleDoneByDay || {},
      reflectionsByDay: parsed.reflectionsByDay || {},
      distractions: Array.isArray(parsed.distractions) ? parsed.distractions : [],
      pomodoroSessions: Array.isArray(parsed.pomodoroSessions) ? parsed.pomodoroSessions : [],
      milestones:
        Array.isArray(parsed.milestones) && parsed.milestones.length > 0
          ? parsed.milestones
          : def.milestones,
    };
  } catch {
    return createDefaultState();
  }
}

export function saveState(state: AppState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota errors
  }
}

export function getCalendarDateForDay(planStartDate: string, day: number): string {
  const [y, m, d] = planStartDate.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  dt.setDate(dt.getDate() + (day - 1));
  const yy = dt.getFullYear();
  const mm = String(dt.getMonth() + 1).padStart(2, '0');
  const dd = String(dt.getDate()).padStart(2, '0');
  return `${yy}-${mm}-${dd}`;
}

export function formatReadableDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  return dt.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function getDayForToday(planStartDate: string, maxDays = 30): number {
  const [sy, sm, sd] = planStartDate.split('-').map(Number);
  const start = new Date(sy, (sm || 1) - 1, sd || 1);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diffDays = Math.floor((today.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1;
  return Math.max(1, Math.min(maxDays, diffDays));
}

export function getDayCompletion(tasks: StudyTask[] = []): {
  completed: number;
  total: number;
  pct: number;
} {
  const total = tasks.length;
  if (total === 0) return { completed: 0, total: 0, pct: 0 };
  const completed = tasks.filter((t) => t.completed).length;
  return {
    completed,
    total,
    pct: Math.round((completed / total) * 100),
  };
}

export function getFocusMinutesForDay(state: AppState, day: number): number {
  const taskMins = (state.tasksByDay[day] || []).reduce(
    (sum, t) => sum + (Number(t.actualMinutes) || 0),
    0
  );
  const pomoMins = state.pomodoroSessions
    .filter((p) => p.day === day)
    .reduce((sum, p) => sum + p.durationMinutes, 0);
  return taskMins + pomoMins;
}

export function calculateStreak(state: AppState): number {
  const maxDay = Math.max(30, (state.currentMonth || 1) * 30);
  let streak = 0;
  let anchor = getDayForToday(state.planStartDate, maxDay);
  const todayHasCompleted = (state.tasksByDay[anchor] || []).some((t) => t.completed);
  if (!todayHasCompleted && anchor > 1) {
    const prevHas = (state.tasksByDay[anchor - 1] || []).some((t) => t.completed);
    if (prevHas) anchor = anchor - 1;
  }
  for (let d = anchor; d >= 1; d--) {
    const hasCompleted = (state.tasksByDay[d] || []).some((t) => t.completed);
    if (hasCompleted) {
      streak++;
    } else {
      break;
    }
  }
  if (streak === 0) {
    let maxCompletedDay = 0;
    for (let d = maxDay; d >= 1; d--) {
      if ((state.tasksByDay[d] || []).some((t) => t.completed)) {
        maxCompletedDay = d;
        break;
      }
    }
    if (maxCompletedDay > 0) {
      for (let d = maxCompletedDay; d >= 1; d--) {
        if ((state.tasksByDay[d] || []).some((t) => t.completed)) streak++;
        else break;
      }
    }
  }
  return streak;
}

export function formatMinutes(mins: number): string {
  if (mins <= 0) return '0m';
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}
