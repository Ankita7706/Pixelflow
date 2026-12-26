import { supabase } from '../lib/supabase';
import {
  AppState,
  DailyReflection,
  DistractionEntry,
  MilestoneItem,
  PomodoroSession,
  StudyTask,
  TaskCategory,
} from '../types';
import {
  createDefaultState,
  getCalendarDateForDay,
  getDayCompletion,
  getFocusMinutesForDay,
  getTodayISO,
} from '../utils/storage';
import { db, dbReplaceAllState, dbSetMeta } from './pixelflowDb';

function groupTasksByDay(rows: StudyTask[], currentMonth = 1): Record<number, StudyTask[]> {
  let maxDay = Math.max(30, currentMonth * 30);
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

export async function fetchSupabaseState(userId: string): Promise<AppState | null> {
  if (!supabase) return null;

  const [
    settingsRes,
    tasksRes,
    scheduleRes,
    distractionsRes,
    pomodoroRes,
    reflectionsRes,
    milestonesRes,
  ] = await Promise.all([
    supabase.from('user_settings').select('*').eq('user_id', userId).maybeSingle(),
    supabase.from('daily_tasks').select('*').eq('user_id', userId),
    supabase.from('schedule_blocks').select('*').eq('user_id', userId),
    supabase
      .from('distraction_logs')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false }),
    supabase
      .from('pomodoro_sessions')
      .select('*')
      .eq('user_id', userId)
      .order('completed_at', { ascending: false }),
    supabase.from('daily_reflections').select('*').eq('user_id', userId),
    supabase.from('milestones').select('*').eq('user_id', userId),
  ]);

  const firstError =
    settingsRes.error ||
    tasksRes.error ||
    scheduleRes.error ||
    distractionsRes.error ||
    pomodoroRes.error ||
    reflectionsRes.error ||
    milestonesRes.error;

  if (firstError) {
    throw new Error(firstError.message);
  }

  const taskRows = tasksRes.data || [];
  if (!settingsRes.data && taskRows.length === 0) {
    return null;
  }

  const tasks: StudyTask[] = taskRows.map((r) => ({
    id: r.id,
    day: r.day,
    title: r.title,
    category: r.category as TaskCategory,
    plannedMinutes: r.planned_minutes,
    actualMinutes: r.actual_minutes,
    completed: r.completed,
    notes: r.notes || '',
    isCustom: Boolean(r.is_custom),
  }));

  const scheduleDoneByDay: Record<number, Record<string, boolean>> = {};
  for (const row of scheduleRes.data || []) {
    if (!scheduleDoneByDay[row.day]) scheduleDoneByDay[row.day] = {};
    scheduleDoneByDay[row.day][row.block_id] = Boolean(row.done);
  }

  const reflectionsByDay: Record<number, DailyReflection> = {};
  for (const r of reflectionsRes.data || []) {
    reflectionsByDay[r.day] = {
      day: r.day,
      accomplished: r.accomplished || '',
      struggled: r.struggled || '',
      improve: r.improve || '',
    };
  }

  const distractions: DistractionEntry[] = (distractionsRes.data || []).map((d) => ({
    id: d.id,
    day: d.day,
    name: d.name,
    category: d.category,
    timeEncountered: d.time_encountered,
    durationMinutes: d.duration_minutes,
    description: d.description || '',
    createdAt: d.created_at,
  }));

  const pomodoroSessions: PomodoroSession[] = (pomodoroRes.data || []).map((p) => ({
    id: p.id,
    day: p.day,
    category: p.category as TaskCategory,
    taskTitle: p.task_title || undefined,
    durationMinutes: p.duration_minutes,
    completedAt: p.completed_at,
  }));

  const milestones: MilestoneItem[] = (milestonesRes.data || []).map((m) => ({
    id: m.id,
    byDay: m.by_day,
    category: m.category as TaskCategory,
    text: m.text,
    completed: Boolean(m.completed),
  }));

  const currentMonth = Math.max(1, Number(settingsRes.data?.current_month || 1));
  const customCategories = Array.isArray(settingsRes.data?.custom_categories)
    ? (settingsRes.data.custom_categories as string[])
    : [];
  const customScheduleBlocks = Array.isArray(settingsRes.data?.custom_schedule_blocks)
    ? (settingsRes.data.custom_schedule_blocks as AppState['customScheduleBlocks'])
    : [];

  return {
    planStartDate: settingsRes.data?.plan_start_date || getTodayISO(),
    selectedDay: Math.max(1, Number(settingsRes.data?.selected_day || 1)),
    currentMonth,
    examMode: Boolean(settingsRes.data?.exam_mode),
    customCategories,
    customScheduleBlocks,
    tasksByDay: groupTasksByDay(tasks, currentMonth),
    scheduleDoneByDay,
    reflectionsByDay,
    distractions,
    pomodoroSessions,
    milestones,
  };
}

function buildStudyHistoryRows(userId: string, state: AppState) {
  const maxDay = Math.max(30, (state.currentMonth || 1) * 30);
  const rows = [];
  for (let d = 1; d <= maxDay; d++) {
    const { completed, total, pct } = getDayCompletion(state.tasksByDay[d] || []);
    const focusMins = getFocusMinutesForDay(state, d);
    const distMins = state.distractions
      .filter((x) => x.day === d)
      .reduce((s, x) => s + x.durationMinutes, 0);
    rows.push({
      user_id: userId,
      day: d,
      date_iso: getCalendarDateForDay(state.planStartDate, d),
      tasks_completed: completed,
      tasks_total: total,
      completion_pct: pct,
      focus_minutes: focusMins,
      distraction_minutes: distMins,
      updated_at: new Date().toISOString(),
    });
  }
  return rows;
}

export async function pushFullStateToSupabase(userId: string, state: AppState): Promise<void> {
  if (!supabase) return;

  const settingsRes = await supabase.from('user_settings').upsert({
    user_id: userId,
    plan_start_date: state.planStartDate,
    selected_day: state.selectedDay,
    current_month: state.currentMonth || 1,
    exam_mode: state.examMode,
    custom_categories: state.customCategories || [],
    custom_schedule_blocks: state.customScheduleBlocks || [],
    updated_at: new Date().toISOString(),
  });
  if (settingsRes.error) throw new Error(settingsRes.error.message);

  const taskRows = Object.values(state.tasksByDay)
    .flat()
    .map((t) => ({
      user_id: userId,
      id: t.id,
      day: t.day,
      title: t.title,
      category: t.category,
      planned_minutes: t.plannedMinutes,
      actual_minutes: t.actualMinutes,
      completed: t.completed,
      notes: t.notes || '',
      is_custom: Boolean(t.isCustom),
      updated_at: new Date().toISOString(),
    }));
  if (taskRows.length > 0) {
    const { error } = await supabase.from('daily_tasks').upsert(taskRows);
    if (error) throw new Error(error.message);
  }

  const schedRows = [];
  for (const [dayStr, blocks] of Object.entries(state.scheduleDoneByDay || {})) {
    const d = Number(dayStr);
    for (const [blockId, done] of Object.entries(blocks)) {
      schedRows.push({
        user_id: userId,
        day: d,
        block_id: blockId,
        done: Boolean(done),
        updated_at: new Date().toISOString(),
      });
    }
  }
  if (schedRows.length > 0) {
    const { error } = await supabase.from('schedule_blocks').upsert(schedRows);
    if (error) throw new Error(error.message);
  }

  const reflRows = Object.values(state.reflectionsByDay || {}).map((r) => ({
    user_id: userId,
    day: r.day,
    accomplished: r.accomplished || '',
    struggled: r.struggled || '',
    improve: r.improve || '',
    updated_at: new Date().toISOString(),
  }));
  if (reflRows.length > 0) {
    const { error } = await supabase.from('daily_reflections').upsert(reflRows);
    if (error) throw new Error(error.message);
  }

  if (state.distractions.length > 0) {
    const distRows = state.distractions.map((d) => ({
      user_id: userId,
      id: d.id,
      day: d.day,
      name: d.name,
      category: d.category,
      time_encountered: d.timeEncountered,
      duration_minutes: d.durationMinutes,
      description: d.description || '',
      created_at: d.createdAt,
    }));
    const { error } = await supabase.from('distraction_logs').upsert(distRows);
    if (error) throw new Error(error.message);
  }

  if (state.pomodoroSessions.length > 0) {
    const pomoRows = state.pomodoroSessions.map((p) => ({
      user_id: userId,
      id: p.id,
      day: p.day,
      category: p.category,
      task_title: p.taskTitle || null,
      duration_minutes: p.durationMinutes,
      completed_at: p.completedAt,
    }));
    const { error } = await supabase.from('pomodoro_sessions').upsert(pomoRows);
    if (error) throw new Error(error.message);
  }

  if (state.milestones.length > 0) {
    const milestoneRows = state.milestones.map((m) => ({
      user_id: userId,
      id: m.id,
      by_day: m.byDay,
      category: m.category,
      text: m.text,
      completed: m.completed,
      updated_at: new Date().toISOString(),
    }));
    const { error } = await supabase.from('milestones').upsert(milestoneRows);
    if (error) throw new Error(error.message);
  }

  const historyRows = buildStudyHistoryRows(userId, state);
  const { error: histErr } = await supabase.from('study_history').upsert(historyRows);
  if (histErr) throw new Error(histErr.message);
}

/**
 * Syncs on login with strict account isolation:
 * - If cloud already has data for this user, loads cloud data and caches it into IndexedDB.
 * - If cloud has no data yet:
 *   - If IndexedDB belonged to a different user, starts fresh (0% progress) so progress never leaks across accounts.
 *   - Otherwise (first-time local-to-cloud migration), migrates localState to Supabase.
 */
export async function syncOrMigrateOnLogin(
  userId: string,
  _userEmail: string | undefined,
  localState: AppState
): Promise<{ state: AppState; migrated: boolean }> {
  const cloudState = await fetchSupabaseState(userId);
  const lastUserRow = await db.meta.get('lastUserId');
  const lastUserId = lastUserRow?.value ? String(lastUserRow.value) : null;

  if (!cloudState) {
    const seed =
      lastUserId && lastUserId !== userId ? createDefaultState() : localState;
    await pushFullStateToSupabase(userId, seed);
    await dbReplaceAllState(seed);
    await dbSetMeta('lastUserId', userId);
    return { state: seed, migrated: true };
  }

  await dbReplaceAllState(cloudState);
  await dbSetMeta('lastUserId', userId);
  return { state: cloudState, migrated: false };
}

// Per-operation immediate Supabase writes

export async function sbUpsertSettings(userId: string, state: AppState): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase.from('user_settings').upsert({
    user_id: userId,
    plan_start_date: state.planStartDate,
    selected_day: state.selectedDay,
    current_month: state.currentMonth || 1,
    exam_mode: state.examMode,
    custom_categories: state.customCategories || [],
    custom_schedule_blocks: state.customScheduleBlocks || [],
    updated_at: new Date().toISOString(),
  });
  if (error) throw new Error(error.message);
}

export async function sbUpsertTask(userId: string, task: StudyTask): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase.from('daily_tasks').upsert({
    user_id: userId,
    id: task.id,
    day: task.day,
    title: task.title,
    category: task.category,
    planned_minutes: task.plannedMinutes,
    actual_minutes: task.actualMinutes,
    completed: task.completed,
    notes: task.notes || '',
    is_custom: Boolean(task.isCustom),
    updated_at: new Date().toISOString(),
  });
  if (error) throw new Error(error.message);
}

export async function sbDeleteTask(userId: string, taskId: string): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase
    .from('daily_tasks')
    .delete()
    .eq('user_id', userId)
    .eq('id', taskId);
  if (error) throw new Error(error.message);
}

export async function sbDeleteDayTasks(userId: string, day: number): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase
    .from('daily_tasks')
    .delete()
    .eq('user_id', userId)
    .eq('day', day);
  if (error) throw new Error(error.message);
}

export async function sbUpsertScheduleBlock(
  userId: string,
  day: number,
  blockId: string,
  done: boolean
): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase.from('schedule_blocks').upsert({
    user_id: userId,
    day,
    block_id: blockId,
    done,
    updated_at: new Date().toISOString(),
  });
  if (error) throw new Error(error.message);
}

export async function sbUpsertReflection(
  userId: string,
  reflection: DailyReflection
): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase.from('daily_reflections').upsert({
    user_id: userId,
    day: reflection.day,
    accomplished: reflection.accomplished || '',
    struggled: reflection.struggled || '',
    improve: reflection.improve || '',
    updated_at: new Date().toISOString(),
  });
  if (error) throw new Error(error.message);
}

export async function sbUpsertDistraction(
  userId: string,
  entry: DistractionEntry
): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase.from('distraction_logs').upsert({
    user_id: userId,
    id: entry.id,
    day: entry.day,
    name: entry.name,
    category: entry.category,
    time_encountered: entry.timeEncountered,
    duration_minutes: entry.durationMinutes,
    description: entry.description || '',
    created_at: entry.createdAt,
  });
  if (error) throw new Error(error.message);
}

export async function sbDeleteDistraction(userId: string, id: string): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase
    .from('distraction_logs')
    .delete()
    .eq('user_id', userId)
    .eq('id', id);
  if (error) throw new Error(error.message);
}

export async function sbInsertPomodoro(
  userId: string,
  session: PomodoroSession
): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase.from('pomodoro_sessions').upsert({
    user_id: userId,
    id: session.id,
    day: session.day,
    category: session.category,
    task_title: session.taskTitle || null,
    duration_minutes: session.durationMinutes,
    completed_at: session.completedAt,
  });
  if (error) throw new Error(error.message);
}

export async function sbUpsertMilestone(
  userId: string,
  milestone: MilestoneItem
): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase.from('milestones').upsert({
    user_id: userId,
    id: milestone.id,
    by_day: milestone.byDay,
    category: milestone.category,
    text: milestone.text,
    completed: milestone.completed,
    updated_at: new Date().toISOString(),
  });
  if (error) throw new Error(error.message);
}

export async function sbUpsertStudyHistoryDay(
  userId: string,
  state: AppState,
  day: number
): Promise<void> {
  if (!supabase) return;
  const { completed, total, pct } = getDayCompletion(state.tasksByDay[day] || []);
  const focusMins = getFocusMinutesForDay(state, day);
  const distMins = state.distractions
    .filter((x) => x.day === day)
    .reduce((s, x) => s + x.durationMinutes, 0);
  const { error } = await supabase.from('study_history').upsert({
    user_id: userId,
    day,
    date_iso: getCalendarDateForDay(state.planStartDate, day),
    tasks_completed: completed,
    tasks_total: total,
    completion_pct: pct,
    focus_minutes: focusMins,
    distraction_minutes: distMins,
    updated_at: new Date().toISOString(),
  });
  if (error) throw new Error(error.message);
}
