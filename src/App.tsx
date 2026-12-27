import { User } from '@supabase/supabase-js';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AccountPage } from './components/AccountPage';
import { Analytics } from './components/Analytics';
import { DailyPlan } from './components/DailyPlan';
import { Dashboard } from './components/Dashboard';
import { History } from './components/History';
import { Navbar } from './components/Navbar';
import { PomodoroTimer, TimerMode, TimerPreset } from './components/PomodoroTimer';
import { lofiAudio, playRetroBeep } from './utils/lofiAudio';
import {
  dbDeleteDistraction,
  dbDeleteTask,
  dbDeleteTasksForDay,
  dbPutDistraction,
  dbPutMilestone,
  dbPutPomodoroSession,
  dbPutReflection,
  dbPutScheduleBlock,
  dbPutTask,
  dbReplaceAllState,
  dbResetToPdfPlan,
  dbSetMeta,
  dbUpdateDistraction,
  loadAppStateFromDb,
} from './db/pixelflowDb';
import {
  fetchSupabaseState,
  pushFullStateToSupabase,
  sbDeleteDayTasks,
  sbDeleteDistraction,
  sbDeleteTask,
  sbInsertPomodoro,
  sbUpsertDistraction,
  sbUpsertMilestone,
  sbUpsertReflection,
  sbUpsertScheduleBlock,
  sbUpsertSettings,
  sbUpsertStudyHistoryDay,
  sbUpsertTask,
  syncOrMigrateOnLogin,
} from './db/supabaseSync';
import { supabase } from './lib/supabase';
import {
  AppState,
  DailyReflection,
  DistractionEntry,
  NavTab,
  PomodoroSession,
  StudyTask,
  TaskCategory,
} from './types';

export function App() {
  const [state, setState] = useState<AppState | null>(null);
  const [activeTab, setActiveTab] = useState<NavTab>('DASHBOARD');

  // Persistent Pomodoro state (runs across all tabs)
  const [pomoPreset, setPomoPreset] = useState<TimerPreset>('25/5');
  const [pomoMode, setPomoMode] = useState<TimerMode>('WORK');
  const [pomoSecondsLeft, setPomoSecondsLeft] = useState(25 * 60);
  const [pomoRunning, setPomoRunning] = useState(false);
  const [pomoSoundEnabled, setPomoSoundEnabled] = useState(true);
  const [pomoLofiEnabled, setPomoLofiEnabled] = useState(true);
  const [pomoCategory, setPomoCategory] = useState<TaskCategory>('GENERAL');
  const [pomoTaskTitle, setPomoTaskTitle] = useState('');
  const pomoEndTimeRef = useRef<number | null>(null);

  const systemStatus: 'PRODUCTIVE' | 'FOCUSING' | 'ON BREAK' = !pomoRunning
    ? 'PRODUCTIVE'
    : pomoMode === 'WORK'
    ? 'FOCUSING'
    : 'ON BREAK';
  const [user, setUser] = useState<User | null>(null);
  const [isOffline, setIsOffline] = useState(() =>
    typeof navigator !== 'undefined' ? !navigator.onLine : false
  );
  const [syncing, setSyncing] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);

  const userRef = useRef<User | null>(null);
  userRef.current = user;

  const stateRef = useRef<AppState | null>(null);
  stateRef.current = state;

  // Track online/offline status & surface any auth redirect errors in URL hash
  useEffect(() => {
    const hash = window.location.hash;
    if (hash && hash.includes('error_description=')) {
      const params = new URLSearchParams(hash.replace(/^#/, ''));
      const desc = params.get('error_description');
      if (desc) {
        setSyncError(`Auth link error: ${desc.replace(/\+/g, ' ')}`);
        window.history.replaceState(null, '', window.location.pathname + window.location.search);
      }
    }
    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // Load IndexedDB immediately, then bind Supabase auth & cloud sync
  useEffect(() => {
    let active = true;

    async function init() {
      const localState = await loadAppStateFromDb();
      if (!active) return;
      setState(localState);

      if (!supabase) return;

      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!active) return;
          if (session?.user) {
        setUser(session.user);
        if (navigator.onLine) {
          setSyncing(true);
          try {
            const { state: synced } = await syncOrMigrateOnLogin(
              session.user.id,
              session.user.email,
              localState
            );
            if (active) setState(synced);
          } catch (err) {
            if (active) {
              setSyncError(err instanceof Error ? err.message : 'Cloud sync failed (using local IndexedDB).');
            }
          } finally {
            if (active) setSyncing(false);
          }
        }
      }
    }

    void init();

    if (!supabase) {
      return () => {
        active = false;
      };
    }

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event, session) => {
      if (!active) return;
      const nextUser = session?.user ?? null;
      setUser(nextUser);

      if (event === 'SIGNED_OUT') {
        const cleanLocal = await dbResetToPdfPlan();
        if (active) setState(cleanLocal);
        return;
      }

      if (nextUser && navigator.onLine) {
        setSyncing(true);
        setSyncError(null);
        try {
          const currentLocal = stateRef.current ?? (await loadAppStateFromDb());
          const { state: synced } = await syncOrMigrateOnLogin(
            nextUser.id,
            nextUser.email,
            currentLocal
          );
          if (active) setState(synced);
        } catch (err) {
          if (active) {
            setSyncError(err instanceof Error ? err.message : 'Cloud sync failed.');
          }
        } finally {
          if (active) setSyncing(false);
        }
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

  const runCloudOp = useCallback(async (op: (uid: string) => Promise<void>) => {
    const uid = userRef.current?.id;
    if (!uid || !supabase || !navigator.onLine) return;
    try {
      setSyncError(null);
      await op(uid);
    } catch (err) {
      setSyncError(
        err instanceof Error
          ? `Cloud save warning: ${err.message} (saved locally in IndexedDB)`
          : 'Cloud save failed (saved locally in IndexedDB)'
      );
    }
  }, []);

  const handleSelectDay = useCallback(
    (day: number) => {
      const clamped = Math.max(1, day);
      void dbSetMeta('selectedDay', clamped);
      setState((prev) => {
        if (!prev) return prev;
        const next = { ...prev, selectedDay: clamped };
        void runCloudOp((uid) => sbUpsertSettings(uid, next));
        return next;
      });
    },
    [runCloudOp]
  );

  const handleAddCategory = useCallback(
    (category: string) => {
      const cleaned = category.trim().toUpperCase();
      if (!cleaned) return;
      setState((prev) => {
        if (!prev) return prev;
        if (prev.customCategories.includes(cleaned)) return prev;
        const nextCats = [...prev.customCategories, cleaned];
        void dbSetMeta('customCategories', JSON.stringify(nextCats));
        const next = { ...prev, customCategories: nextCats };
        void runCloudOp((uid) => sbUpsertSettings(uid, next));
        return next;
      });
    },
    [runCloudOp]
  );

  const handleExtendNextMonth = useCallback(() => {
    setState((prev) => {
      if (!prev) return prev;
      const nextMonth = (prev.currentMonth || 1) + 1;
      const startDay = (nextMonth - 1) * 30 + 1;
      const nextTasksByDay = { ...prev.tasksByDay };
      for (let d = startDay; d < startDay + 30; d++) {
        if (!nextTasksByDay[d]) nextTasksByDay[d] = [];
      }
      void dbSetMeta('currentMonth', nextMonth);
      void dbSetMeta('selectedDay', startDay);
      const next: AppState = {
        ...prev,
        currentMonth: nextMonth,
        selectedDay: startDay,
        tasksByDay: nextTasksByDay,
      };
      void runCloudOp((uid) => sbUpsertSettings(uid, next));
      return next;
    });
  }, [runCloudOp]);

  const handleSetStartDate = useCallback(
    (iso: string) => {
      void dbSetMeta('planStartDate', iso);
      setState((prev) => {
        if (!prev) return prev;
        const next = { ...prev, planStartDate: iso };
        void runCloudOp((uid) => sbUpsertSettings(uid, next));
        return next;
      });
    },
    [runCloudOp]
  );

  const handleToggleTask = useCallback(
    (day: number, taskId: string) => {
      setState((prev) => {
        if (!prev) return prev;
        const list = prev.tasksByDay[day] || [];
        let changedTask: StudyTask | null = null;
        const updated = list.map((t) => {
          if (t.id !== taskId) return t;
          const nextCompleted = !t.completed;
          changedTask = {
            ...t,
            completed: nextCompleted,
            actualMinutes:
              nextCompleted && t.actualMinutes === 0 ? t.plannedMinutes : t.actualMinutes,
          };
          return changedTask;
        });
        const nextState: AppState = {
          ...prev,
          tasksByDay: { ...prev.tasksByDay, [day]: updated },
        };
        if (changedTask) {
          const taskToSave = changedTask;
          void dbPutTask(taskToSave);
          void runCloudOp(async (uid) => {
            await sbUpsertTask(uid, taskToSave);
            await sbUpsertStudyHistoryDay(uid, nextState, day);
          });
        }
        return nextState;
      });
    },
    [runCloudOp]
  );

  const handleUpdateTask = useCallback(
    (day: number, taskId: string, patch: Partial<StudyTask>) => {
      setState((prev) => {
        if (!prev) return prev;
        const list = prev.tasksByDay[day] || [];
        let changedTask: StudyTask | null = null;
        const updated = list.map((t) => {
          if (t.id !== taskId) return t;
          changedTask = { ...t, ...patch };
          return changedTask;
        });
        const nextState: AppState = {
          ...prev,
          tasksByDay: { ...prev.tasksByDay, [day]: updated },
        };
        if (changedTask) {
          const taskToSave = changedTask;
          void dbPutTask(taskToSave);
          void runCloudOp(async (uid) => {
            await sbUpsertTask(uid, taskToSave);
            await sbUpsertStudyHistoryDay(uid, nextState, day);
          });
        }
        return nextState;
      });
    },
    [runCloudOp]
  );

  const handleAddCustomTask = useCallback(
    (day: number, title: string, category: TaskCategory, plannedMinutes: number) => {
      const newTask: StudyTask = {
        id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        day,
        title,
        category,
        plannedMinutes,
        actualMinutes: 0,
        completed: false,
        notes: '',
        isCustom: true,
      };
      void dbPutTask(newTask);
      setState((prev) => {
        if (!prev) return prev;
        const nextState: AppState = {
          ...prev,
          tasksByDay: {
            ...prev.tasksByDay,
            [day]: [...(prev.tasksByDay[day] || []), newTask],
          },
        };
        void runCloudOp(async (uid) => {
          await sbUpsertTask(uid, newTask);
          await sbUpsertStudyHistoryDay(uid, nextState, day);
        });
        return nextState;
      });
    },
    [runCloudOp]
  );

  const handleDeleteTask = useCallback(
    (day: number, taskId: string) => {
      void dbDeleteTask(taskId);
      setState((prev) => {
        if (!prev) return prev;
        const nextState: AppState = {
          ...prev,
          tasksByDay: {
            ...prev.tasksByDay,
            [day]: (prev.tasksByDay[day] || []).filter((t) => t.id !== taskId),
          },
        };
        void runCloudOp(async (uid) => {
          await sbDeleteTask(uid, taskId);
          await sbUpsertStudyHistoryDay(uid, nextState, day);
        });
        return nextState;
      });
    },
    [runCloudOp]
  );

  const handleClearDayTasks = useCallback(
    (day: number) => {
      void dbDeleteTasksForDay(day);
      setState((prev) => {
        if (!prev) return prev;
        const nextState: AppState = {
          ...prev,
          tasksByDay: {
            ...prev.tasksByDay,
            [day]: [],
          },
        };
        void runCloudOp(async (uid) => {
          await sbDeleteDayTasks(uid, day);
          await sbUpsertStudyHistoryDay(uid, nextState, day);
        });
        return nextState;
      });
    },
    [runCloudOp]
  );

  const handleToggleScheduleBlock = useCallback(
    (day: number, blockId: string) => {
      setState((prev) => {
        if (!prev) return prev;
        const dayMap = prev.scheduleDoneByDay[day] || {};
        const nextDone = !dayMap[blockId];
        void dbPutScheduleBlock(day, blockId, nextDone);
        void runCloudOp((uid) => sbUpsertScheduleBlock(uid, day, blockId, nextDone));
        return {
          ...prev,
          scheduleDoneByDay: {
            ...prev.scheduleDoneByDay,
            [day]: { ...dayMap, [blockId]: nextDone },
          },
        };
      });
    },
    [runCloudOp]
  );

  const handleAddScheduleBlock = useCallback(
    (startTime: string, endTime: string, label: string) => {
      const [sh, sm] = startTime.split(':').map(Number);
      const [eh, em] = endTime.split(':').map(Number);
      const startMinutes = (sh || 0) * 60 + (sm || 0);
      const endMinutes = (eh || 0) * 60 + (em || 0);
      const newBlock = {
        id: `sched-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        timeRange: `${startTime}-${endTime}`,
        startMinutes,
        endMinutes,
        label,
      };
      setState((prev) => {
        if (!prev) return prev;
        const nextBlocks = [...prev.customScheduleBlocks, newBlock].sort(
          (a, b) => a.startMinutes - b.startMinutes
        );
        void dbSetMeta('customScheduleBlocks', JSON.stringify(nextBlocks));
        const next = { ...prev, customScheduleBlocks: nextBlocks };
        void runCloudOp((uid) => sbUpsertSettings(uid, next));
        return next;
      });
    },
    [runCloudOp]
  );

  const handleDeleteScheduleBlock = useCallback(
    (blockId: string) => {
      setState((prev) => {
        if (!prev) return prev;
        const nextBlocks = prev.customScheduleBlocks.filter((b) => b.id !== blockId);
        void dbSetMeta('customScheduleBlocks', JSON.stringify(nextBlocks));
        const next = { ...prev, customScheduleBlocks: nextBlocks };
        void runCloudOp((uid) => sbUpsertSettings(uid, next));
        return next;
      });
    },
    [runCloudOp]
  );

  const handleToggleExamMode = useCallback(() => {
    setState((prev) => {
      if (!prev) return prev;
      const nextMode = !prev.examMode;
      void dbSetMeta('examMode', nextMode);
      const next = { ...prev, examMode: nextMode };
      void runCloudOp((uid) => sbUpsertSettings(uid, next));
      return next;
    });
  }, [runCloudOp]);

  const handleSaveReflection = useCallback(
    (day: number, reflection: DailyReflection) => {
      void dbPutReflection(reflection);
      void runCloudOp((uid) => sbUpsertReflection(uid, reflection));
      setState((prev) =>
        prev
          ? {
              ...prev,
              reflectionsByDay: { ...prev.reflectionsByDay, [day]: reflection },
            }
          : prev
      );
    },
    [runCloudOp]
  );

  const handleAddDistraction = useCallback(
    (entry: Omit<DistractionEntry, 'id' | 'createdAt'>) => {
      const full: DistractionEntry = {
        ...entry,
        id: `dist-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        createdAt: new Date().toISOString(),
      };
      void dbPutDistraction(full);
      setState((prev) => {
        if (!prev) return prev;
        const nextState: AppState = {
          ...prev,
          distractions: [full, ...prev.distractions],
        };
        void runCloudOp(async (uid) => {
          await sbUpsertDistraction(uid, full);
          await sbUpsertStudyHistoryDay(uid, nextState, full.day);
        });
        return nextState;
      });
    },
    [runCloudOp]
  );

  const handleUpdateDistraction = useCallback(
    (id: string, patch: Partial<DistractionEntry>) => {
      void dbUpdateDistraction(id, patch);
      setState((prev) => {
        if (!prev) return prev;
        const existing = prev.distractions.find((d) => d.id === id);
        const updatedEntry = existing ? { ...existing, ...patch } : null;
        const nextDistractions = prev.distractions.map((d) =>
          d.id === id && updatedEntry ? updatedEntry : d
        );
        const nextState: AppState = { ...prev, distractions: nextDistractions };
        if (updatedEntry) {
          void runCloudOp(async (uid) => {
            await sbUpsertDistraction(uid, updatedEntry);
            await sbUpsertStudyHistoryDay(uid, nextState, updatedEntry.day);
          });
        }
        return nextState;
      });
    },
    [runCloudOp]
  );

  const handleDeleteDistraction = useCallback(
    (id: string) => {
      void dbDeleteDistraction(id);
      setState((prev) => {
        if (!prev) return prev;
        const target = prev.distractions.find((d) => d.id === id);
        const nextState: AppState = {
          ...prev,
          distractions: prev.distractions.filter((d) => d.id !== id),
        };
        void runCloudOp(async (uid) => {
          await sbDeleteDistraction(uid, id);
          if (target) await sbUpsertStudyHistoryDay(uid, nextState, target.day);
        });
        return nextState;
      });
    },
    [runCloudOp]
  );

  const handleLogPomodoro = useCallback(
    (day: number, category: TaskCategory, durationMinutes: number, taskTitle?: string) => {
      const session: PomodoroSession = {
        id: `pomo-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        day,
        category,
        durationMinutes,
        taskTitle,
        completedAt: new Date().toISOString(),
      };
      void dbPutPomodoroSession(session);
      setState((prev) => {
        if (!prev) return prev;
        const nextState: AppState = {
          ...prev,
          pomodoroSessions: [session, ...prev.pomodoroSessions],
        };
        void runCloudOp(async (uid) => {
          await sbInsertPomodoro(uid, session);
          await sbUpsertStudyHistoryDay(uid, nextState, day);
        });
        return nextState;
      });
    },
    [runCloudOp]
  );

  const getPomoDurationMinutes = useCallback((m: TimerMode, p: TimerPreset) => {
    if (m === 'WORK') return p === '50/10' ? 50 : 25;
    if (m === 'SHORT_BREAK') return p === '50/10' ? 10 : 5;
    return 15;
  }, []);

  // Lofi background sound synced with timer running + lofiEnabled
  useEffect(() => {
    if (pomoRunning && pomoLofiEnabled) {
      lofiAudio.start();
    } else {
      lofiAudio.stop();
    }
  }, [pomoRunning, pomoLofiEnabled]);

  // Persistent background countdown across all tabs using wall-clock timestamp
  useEffect(() => {
    if (!pomoRunning) {
      pomoEndTimeRef.current = null;
      return;
    }
    if (!pomoEndTimeRef.current) {
      pomoEndTimeRef.current = Date.now() + pomoSecondsLeft * 1000;
    }
    const id = window.setInterval(() => {
      if (!pomoEndTimeRef.current) return;
      const remaining = Math.max(0, Math.ceil((pomoEndTimeRef.current - Date.now()) / 1000));
      setPomoSecondsLeft(remaining);
      if (remaining <= 0) {
        window.clearInterval(id);
        pomoEndTimeRef.current = null;
        setPomoRunning(false);
        if (pomoSoundEnabled) playRetroBeep();
        if (pomoMode === 'WORK') {
          const day = stateRef.current?.selectedDay || 1;
          handleLogPomodoro(
            day,
            pomoCategory,
            getPomoDurationMinutes('WORK', pomoPreset),
            pomoTaskTitle || undefined
          );
        }
      }
    }, 500);
    return () => window.clearInterval(id);
  }, [
    pomoRunning,
    pomoMode,
    pomoPreset,
    pomoCategory,
    pomoTaskTitle,
    pomoSoundEnabled,
    getPomoDurationMinutes,
    handleLogPomodoro,
  ]);

  const handleSelectPomoPreset = useCallback(
    (newPreset: TimerPreset) => {
      setPomoRunning(false);
      pomoEndTimeRef.current = null;
      setPomoPreset(newPreset);
      setPomoSecondsLeft(getPomoDurationMinutes(pomoMode, newPreset) * 60);
    },
    [pomoMode, getPomoDurationMinutes]
  );

  const handleSwitchPomoMode = useCallback(
    (newMode: TimerMode) => {
      setPomoRunning(false);
      pomoEndTimeRef.current = null;
      setPomoMode(newMode);
      setPomoSecondsLeft(getPomoDurationMinutes(newMode, pomoPreset) * 60);
    },
    [pomoPreset, getPomoDurationMinutes]
  );

  const handleTogglePomoRunning = useCallback(() => {
    setPomoRunning((prev) => {
      const next = !prev;
      if (next) {
        pomoEndTimeRef.current = Date.now() + pomoSecondsLeft * 1000;
      } else {
        pomoEndTimeRef.current = null;
      }
      return next;
    });
  }, [pomoSecondsLeft]);

  const handleResetPomo = useCallback(() => {
    setPomoRunning(false);
    pomoEndTimeRef.current = null;
    setPomoSecondsLeft(getPomoDurationMinutes(pomoMode, pomoPreset) * 60);
  }, [pomoMode, pomoPreset, getPomoDurationMinutes]);

  const handleLogAndNextPomo = useCallback(() => {
    if (pomoMode === 'WORK') {
      const totalMins = getPomoDurationMinutes('WORK', pomoPreset);
      const elapsed = Math.max(1, totalMins - Math.floor(pomoSecondsLeft / 60));
      handleLogPomodoro(stateRef.current?.selectedDay || 1, pomoCategory, elapsed, pomoTaskTitle || undefined);
      handleSwitchPomoMode('SHORT_BREAK');
    } else {
      handleSwitchPomoMode('WORK');
    }
  }, [
    pomoMode,
    pomoPreset,
    pomoSecondsLeft,
    pomoCategory,
    pomoTaskTitle,
    getPomoDurationMinutes,
    handleLogPomodoro,
    handleSwitchPomoMode,
  ]);

  const handleToggleMilestone = useCallback(
    (id: string) => {
      setState((prev) => {
        if (!prev) return prev;
        const updated = prev.milestones.map((m) => {
          if (m.id !== id) return m;
          const next = { ...m, completed: !m.completed };
          void dbPutMilestone(next);
          void runCloudOp((uid) => sbUpsertMilestone(uid, next));
          return next;
        });
        return { ...prev, milestones: updated };
      });
    },
    [runCloudOp]
  );

  const handleExportBackup = useCallback(async () => {
    const latest = await loadAppStateFromDb();
    const payload = {
      app: 'PIXELFLOW',
      version: 1,
      exportedAt: new Date().toISOString(),
      data: latest,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `pixelflow-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }, []);

  const handleImportBackup = useCallback(
    async (file: File) => {
      const text = await file.text();
      const parsed = JSON.parse(text) as { data?: AppState } & Partial<AppState>;
      const candidate = parsed.data ?? (parsed as AppState);
      if (!candidate || typeof candidate !== 'object' || !candidate.tasksByDay) {
        throw new Error('Missing tasksByDay in backup JSON');
      }
      await dbReplaceAllState(candidate);
      const reloaded = await loadAppStateFromDb();
      setState(reloaded);
      await runCloudOp((uid) => pushFullStateToSupabase(uid, reloaded));
    },
    [runCloudOp]
  );

  const handleResetAll = useCallback(async () => {
    const fresh = await dbResetToPdfPlan();
    setState(fresh);
    await runCloudOp((uid) => pushFullStateToSupabase(uid, fresh));
  }, [runCloudOp]);

  const handlePushLocalToCloud = useCallback(async () => {
    if (!userRef.current) return;
    setSyncing(true);
    try {
      const local = await loadAppStateFromDb();
      await pushFullStateToSupabase(userRef.current.id, local);
    } finally {
      setSyncing(false);
    }
  }, []);

  const handlePullCloudToLocal = useCallback(async () => {
    if (!userRef.current) return;
    setSyncing(true);
    try {
      const cloud = await fetchSupabaseState(userRef.current.id);
      if (cloud) {
        await dbReplaceAllState(cloud);
        setState(cloud);
      }
    } finally {
      setSyncing(false);
    }
  }, []);

  if (!state) {
    return (
      <>
        <div className="crt-overlay" aria-hidden="true" />
        <main className="app-shell">
          <div
            className="brutal-card"
            style={{
              backgroundColor: 'var(--ink)',
              color: 'var(--accent-mint)',
              marginTop: 40,
            }}
          >
            &gt; MOUNTING INDEXEDDB &amp; SUPABASE SYNC... RESTORING SESSION
            <span className="cursor-blink">_</span>
          </div>
        </main>
      </>
    );
  }

  return (
    <>
      <div className="crt-overlay" aria-hidden="true" />
      <Navbar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        systemStatus={systemStatus}
        timerText={
          pomoRunning
            ? `${String(Math.floor(pomoSecondsLeft / 60)).padStart(2, '0')}:${String(
                pomoSecondsLeft % 60
              ).padStart(2, '0')}`
            : null
        }
        userEmail={user?.email}
        isOffline={isOffline}
        syncing={syncing}
        onOpenAuth={() => setActiveTab('ACCOUNT')}
      />

      <main className="app-shell">
        {isOffline && (
          <div
            className="brutal-panel"
            style={{
              padding: '8px 12px',
              marginBottom: 14,
              background: 'var(--accent-peach)',
            }}
          >
            OFFLINE MODE: Changes are saved locally in IndexedDB.
          </div>
        )}

        {syncError && (
          <div
            className="brutal-panel"
            style={{
              padding: '8px 12px',
              marginBottom: 14,
              background: 'var(--shadow-coral)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 10,
            }}
          >
            <span>{syncError}</span>
            <button
              type="button"
              className="brutal-btn brutal-btn-ghost"
              style={{ padding: '2px 8px' }}
              onClick={() => setSyncError(null)}
            >
              DISMISS
            </button>
          </div>
        )}

        {activeTab === 'DASHBOARD' && (
          <Dashboard
            state={state}
            onToggleTask={handleToggleTask}
            onAddCustomTask={handleAddCustomTask}
            onDeleteTask={handleDeleteTask}
            onAddCategory={handleAddCategory}
            onToggleScheduleBlock={handleToggleScheduleBlock}
            onAddScheduleBlock={handleAddScheduleBlock}
            onDeleteScheduleBlock={handleDeleteScheduleBlock}
            onToggleExamMode={handleToggleExamMode}
            onNavigate={setActiveTab}
            onSelectDay={handleSelectDay}
          />
        )}

        {activeTab === 'DAILY PLAN' && (
          <DailyPlan
            state={state}
            onSelectDay={handleSelectDay}
            onSetStartDate={handleSetStartDate}
            onToggleTask={handleToggleTask}
            onUpdateTask={handleUpdateTask}
            onAddCustomTask={handleAddCustomTask}
            onDeleteTask={handleDeleteTask}
            onClearDayTasks={handleClearDayTasks}
            onAddCategory={handleAddCategory}
            onExtendNextMonth={handleExtendNextMonth}
            onSaveReflection={handleSaveReflection}
            onAddDistraction={handleAddDistraction}
            onUpdateDistraction={handleUpdateDistraction}
            onDeleteDistraction={handleDeleteDistraction}
          />
        )}

        {activeTab === 'ANALYTICS' && (
          <Analytics state={state} onToggleMilestone={handleToggleMilestone} />
        )}

        {activeTab === 'POMODORO' && (
          <PomodoroTimer
            state={state}
            preset={pomoPreset}
            mode={pomoMode}
            secondsLeft={pomoSecondsLeft}
            running={pomoRunning}
            soundEnabled={pomoSoundEnabled}
            lofiEnabled={pomoLofiEnabled}
            category={pomoCategory}
            taskTitle={pomoTaskTitle}
            onSelectPreset={handleSelectPomoPreset}
            onSwitchMode={handleSwitchPomoMode}
            onToggleRunning={handleTogglePomoRunning}
            onReset={handleResetPomo}
            onLogAndNext={handleLogAndNextPomo}
            onToggleSound={() => setPomoSoundEnabled((s) => !s)}
            onToggleLofi={() => setPomoLofiEnabled((l) => !l)}
            onChangeCategory={setPomoCategory}
            onChangeTaskTitle={setPomoTaskTitle}
            onAddCategory={handleAddCategory}
          />
        )}

        {activeTab === 'HISTORY' && (
          <History
            state={state}
            onSelectDay={handleSelectDay}
            onNavigate={setActiveTab}
            onExtendNextMonth={handleExtendNextMonth}
            onExportBackup={handleExportBackup}
            onImportBackup={handleImportBackup}
            onResetAll={handleResetAll}
          />
        )}

        {activeTab === 'ACCOUNT' && (
          <AccountPage
            user={user}
            syncing={syncing}
            onPushLocalToCloud={handlePushLocalToCloud}
            onPullCloudToLocal={handlePullCloudToLocal}
            onContinueToDashboard={() => setActiveTab('DASHBOARD')}
          />
        )}
      </main>
    </>
  );
}

export default App;
