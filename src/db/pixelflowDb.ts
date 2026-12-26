import Dexie, { Table } from 'dexie';
import { INITIAL_MILESTONES } from '../data/studyPlan';
import {
  AppState,
  DailyReflection,
  DistractionEntry,
  MilestoneItem,
  PomodoroSession,
  StudyTask,
} from '../types';
import { createDefaultState, getTodayISO } from '../utils/storage';

interface MetaRow {
  key: string;
  value: string | number | boolean;
}

interface ScheduleBlockRow {
  id: string; // `${day}:${blockId}`
  day: number;
  blockId: string;
  done: boolean;
}

class PixelFlowDatabase extends Dexie {
  meta!: Table<MetaRow, string>;
  tasks!: Table<StudyTask, string>;
  scheduleBlocks!: Table<ScheduleBlockRow, string>;
  reflections!: Table<DailyReflection, number>;
  distractions!: Table<DistractionEntry, string>;
  pomodoroSessions!: Table<PomodoroSession, string>;
  milestones!: Table<MilestoneItem, string>;

  constructor() {
    super('PixelFlowDB');
    this.version(1).stores({
      meta: 'key',
      tasks: 'id, day, category',
      scheduleBlocks: 'id, day',
      reflections: 'day',
      distractions: 'id, day, category, createdAt',
      pomodoroSessions: 'id, day, category, completedAt',
      milestones: 'id, byDay',
    });
  }
}

export const db = new PixelFlowDatabase();

const LEGACY_LOCALSTORAGE_KEY = 'pixelflow_flask_v1_state';

function flattenTasks(tasksByDay: Record<number, StudyTask[]>): StudyTask[] {
  const rows: StudyTask[] = [];
  for (const list of Object.values(tasksByDay)) {
    for (const t of list) rows.push(t);
  }
  return rows;
}

function groupTasksByDay(rows: StudyTask[], totalMonths = 1): Record<number, StudyTask[]> {
  let maxDay = Math.max(30, totalMonths * 30);
  for (const t of rows) {
    if (t.day > maxDay) maxDay = Math.ceil(t.day / 30) * 30;
  }
  const grouped: Record<number, StudyTask[]> = {};
  for (let d = 1; d <= maxDay; d++) grouped[d] = [];
  for (const t of rows) {
    if (!grouped[t.day]) grouped[t.day] = [];
    grouped[t.day].push(t);
  }
  return grouped;
}

export async function loadAppStateFromDb(): Promise<AppState> {
  const [initRow, taskCount] = await Promise.all([
    db.meta.get('initialized'),
    db.tasks.count(),
  ]);

  // Never initialize with sample data if real user data already exists
  if (!initRow && taskCount === 0) {
    let seedState: AppState | null = null;
    try {
      const legacyRaw = localStorage.getItem(LEGACY_LOCALSTORAGE_KEY);
      if (legacyRaw) {
        const parsed = JSON.parse(legacyRaw) as AppState;
        if (parsed && parsed.tasksByDay) {
          seedState = parsed;
        }
      }
    } catch {
      seedState = null;
    }

    const initialTasks = seedState
      ? flattenTasks(seedState.tasksByDay)
      : flattenTasks(createDefaultState().tasksByDay);
    const initialMilestones =
      seedState && Array.isArray(seedState.milestones) && seedState.milestones.length > 0
        ? seedState.milestones
        : INITIAL_MILESTONES;

    await db.transaction(
      'rw',
      [
        db.meta,
        db.tasks,
        db.scheduleBlocks,
        db.reflections,
        db.distractions,
        db.pomodoroSessions,
        db.milestones,
      ],
      async () => {
        await db.meta.bulkPut([
          { key: 'initialized', value: true },
          { key: 'planStartDate', value: seedState?.planStartDate || getTodayISO() },
          { key: 'selectedDay', value: seedState?.selectedDay || 1 },
          { key: 'currentMonth', value: seedState?.currentMonth || 1 },
          { key: 'examMode', value: Boolean(seedState?.examMode) },
          {
            key: 'customCategories',
            value: JSON.stringify(seedState?.customCategories || []),
          },
          {
            key: 'customScheduleBlocks',
            value: JSON.stringify(seedState?.customScheduleBlocks || []),
          },
        ]);
        await db.tasks.bulkPut(initialTasks);
        await db.milestones.bulkPut(initialMilestones);

        if (seedState?.scheduleDoneByDay) {
          const schedRows: ScheduleBlockRow[] = [];
          for (const [dayStr, blocks] of Object.entries(seedState.scheduleDoneByDay)) {
            const d = Number(dayStr);
            for (const [blockId, done] of Object.entries(blocks)) {
              schedRows.push({ id: `${d}:${blockId}`, day: d, blockId, done: Boolean(done) });
            }
          }
          if (schedRows.length > 0) await db.scheduleBlocks.bulkPut(schedRows);
        }
        if (seedState?.reflectionsByDay) {
          const reflRows = Object.values(seedState.reflectionsByDay);
          if (reflRows.length > 0) await db.reflections.bulkPut(reflRows);
        }
        if (seedState?.distractions?.length) {
          await db.distractions.bulkPut(seedState.distractions);
        }
        if (seedState?.pomodoroSessions?.length) {
          await db.pomodoroSessions.bulkPut(seedState.pomodoroSessions);
        }
      }
    );
  }

  const [
    metaRows,
    taskRows,
    scheduleRows,
    reflectionRows,
    distractionRows,
    pomodoroRows,
    milestoneRows,
  ] = await Promise.all([
    db.meta.toArray(),
    db.tasks.toArray(),
    db.scheduleBlocks.toArray(),
    db.reflections.toArray(),
    db.distractions.toArray(),
    db.pomodoroSessions.toArray(),
    db.milestones.toArray(),
  ]);

  const metaMap = new Map(metaRows.map((r) => [r.key, r.value]));

  let customCategories: string[] = [];
  try {
    const rawCats = metaMap.get('customCategories');
    if (typeof rawCats === 'string') {
      const parsed = JSON.parse(rawCats);
      if (Array.isArray(parsed)) customCategories = parsed;
    }
  } catch {
    customCategories = [];
  }

  let customScheduleBlocks = [] as AppState['customScheduleBlocks'];
  try {
    const rawBlocks = metaMap.get('customScheduleBlocks');
    if (typeof rawBlocks === 'string') {
      const parsed = JSON.parse(rawBlocks);
      if (Array.isArray(parsed)) customScheduleBlocks = parsed;
    }
  } catch {
    customScheduleBlocks = [];
  }

  const currentMonth = Math.max(1, Number(metaMap.get('currentMonth') || 1));

  const scheduleDoneByDay: Record<number, Record<string, boolean>> = {};
  for (const row of scheduleRows) {
    if (!scheduleDoneByDay[row.day]) scheduleDoneByDay[row.day] = {};
    scheduleDoneByDay[row.day][row.blockId] = row.done;
  }

  const reflectionsByDay: Record<number, DailyReflection> = {};
  for (const r of reflectionRows) {
    reflectionsByDay[r.day] = r;
  }

  distractionRows.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  pomodoroRows.sort((a, b) => b.completedAt.localeCompare(a.completedAt));

  return {
    planStartDate: String(metaMap.get('planStartDate') || getTodayISO()),
    selectedDay: Math.max(1, Number(metaMap.get('selectedDay') || 1)),
    currentMonth,
    examMode: Boolean(metaMap.get('examMode') || false),
    customCategories,
    customScheduleBlocks,
    tasksByDay: groupTasksByDay(taskRows, currentMonth),
    scheduleDoneByDay,
    reflectionsByDay,
    distractions: distractionRows,
    pomodoroSessions: pomodoroRows,
    milestones: milestoneRows,
  };
}

// Immediate write-through helpers (independent of React state)

export async function dbSetMeta(key: string, value: string | number | boolean): Promise<void> {
  await db.meta.put({ key, value });
}

export async function dbPutTask(task: StudyTask): Promise<void> {
  await db.tasks.put(task);
}

export async function dbPutTasksBatch(tasks: StudyTask[]): Promise<void> {
  if (tasks.length > 0) await db.tasks.bulkPut(tasks);
}

export async function dbDeleteTask(taskId: string): Promise<void> {
  await db.tasks.delete(taskId);
}

export async function dbDeleteTasksForDay(day: number): Promise<void> {
  await db.tasks.where('day').equals(day).delete();
}

export async function dbPutScheduleBlock(day: number, blockId: string, done: boolean): Promise<void> {
  await db.scheduleBlocks.put({ id: `${day}:${blockId}`, day, blockId, done });
}

export async function dbPutReflection(reflection: DailyReflection): Promise<void> {
  await db.reflections.put(reflection);
}

export async function dbPutDistraction(entry: DistractionEntry): Promise<void> {
  await db.distractions.put(entry);
}

export async function dbUpdateDistraction(
  id: string,
  patch: Partial<DistractionEntry>
): Promise<void> {
  await db.distractions.update(id, patch);
}

export async function dbDeleteDistraction(id: string): Promise<void> {
  await db.distractions.delete(id);
}

export async function dbPutPomodoroSession(session: PomodoroSession): Promise<void> {
  await db.pomodoroSessions.put(session);
}

export async function dbPutMilestone(milestone: MilestoneItem): Promise<void> {
  await db.milestones.put(milestone);
}

export async function dbReplaceAllState(state: AppState): Promise<void> {
  await db.transaction(
    'rw',
    [
      db.meta,
      db.tasks,
      db.scheduleBlocks,
      db.reflections,
      db.distractions,
      db.pomodoroSessions,
      db.milestones,
    ],
    async () => {
      await Promise.all([
        db.meta.clear(),
        db.tasks.clear(),
        db.scheduleBlocks.clear(),
        db.reflections.clear(),
        db.distractions.clear(),
        db.pomodoroSessions.clear(),
        db.milestones.clear(),
      ]);

      await db.meta.bulkPut([
        { key: 'initialized', value: true },
        { key: 'planStartDate', value: state.planStartDate || getTodayISO() },
        { key: 'selectedDay', value: state.selectedDay || 1 },
        { key: 'currentMonth', value: state.currentMonth || 1 },
        { key: 'examMode', value: Boolean(state.examMode) },
        {
          key: 'customCategories',
          value: JSON.stringify(state.customCategories || []),
        },
        {
          key: 'customScheduleBlocks',
          value: JSON.stringify(state.customScheduleBlocks || []),
        },
      ]);

      const tasks = flattenTasks(state.tasksByDay || {});
      if (tasks.length > 0) await db.tasks.bulkPut(tasks);

      const schedRows: ScheduleBlockRow[] = [];
      for (const [dayStr, blocks] of Object.entries(state.scheduleDoneByDay || {})) {
        const d = Number(dayStr);
        for (const [blockId, done] of Object.entries(blocks)) {
          schedRows.push({ id: `${d}:${blockId}`, day: d, blockId, done: Boolean(done) });
        }
      }
      if (schedRows.length > 0) await db.scheduleBlocks.bulkPut(schedRows);

      const reflRows = Object.values(state.reflectionsByDay || {});
      if (reflRows.length > 0) await db.reflections.bulkPut(reflRows);

      if (state.distractions?.length) await db.distractions.bulkPut(state.distractions);
      if (state.pomodoroSessions?.length) await db.pomodoroSessions.bulkPut(state.pomodoroSessions);

      if (state.milestones?.length) {
        await db.milestones.bulkPut(state.milestones);
      }
    }
  );
}

export async function dbResetToPdfPlan(): Promise<AppState> {
  const fresh = createDefaultState();
  await dbReplaceAllState(fresh);
  return fresh;
}
