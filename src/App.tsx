import { useCallback, useEffect, useState } from 'react';
import { Analytics } from './components/Analytics';
import { DailyPlan } from './components/DailyPlan';
import { Dashboard } from './components/Dashboard';
import { History } from './components/History';
import { Navbar } from './components/Navbar';
import { PomodoroTimer } from './components/PomodoroTimer';
import {
  dbDeleteDistraction,
  dbDeleteTask,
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
  const [systemStatus, setSystemStatus] = useState<'PRODUCTIVE' | 'FOCUSING' | 'ON BREAK'>(
    'PRODUCTIVE'
  );

  useEffect(() => {
    let active = true;
    loadAppStateFromDb().then((loaded) => {
      if (active) setState(loaded);
    });
    return () => {
      active = false;
    };
  }, []);

  const handleSelectDay = useCallback((day: number) => {
    const clamped = Math.max(1, Math.min(30, day));
    void dbSetMeta('selectedDay', clamped);
    setState((prev) => (prev ? { ...prev, selectedDay: clamped } : prev));
  }, []);

  const handleSetStartDate = useCallback((iso: string) => {
    void dbSetMeta('planStartDate', iso);
    setState((prev) => (prev ? { ...prev, planStartDate: iso } : prev));
  }, []);

  const handleToggleTask = useCallback((day: number, taskId: string) => {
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
      if (changedTask) void dbPutTask(changedTask);
      return {
        ...prev,
        tasksByDay: { ...prev.tasksByDay, [day]: updated },
      };
    });
  }, []);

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
        if (changedTask) void dbPutTask(changedTask);
        return {
          ...prev,
          tasksByDay: { ...prev.tasksByDay, [day]: updated },
        };
      });
    },
    []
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
      setState((prev) =>
        prev
          ? {
              ...prev,
              tasksByDay: {
                ...prev.tasksByDay,
                [day]: [...(prev.tasksByDay[day] || []), newTask],
              },
            }
          : prev
      );
    },
    []
  );

  const handleDeleteTask = useCallback((day: number, taskId: string) => {
    void dbDeleteTask(taskId);
    setState((prev) =>
      prev
        ? {
            ...prev,
            tasksByDay: {
              ...prev.tasksByDay,
              [day]: (prev.tasksByDay[day] || []).filter((t) => t.id !== taskId),
            },
          }
        : prev
    );
  }, []);

  const handleToggleScheduleBlock = useCallback((day: number, blockId: string) => {
    setState((prev) => {
      if (!prev) return prev;
      const dayMap = prev.scheduleDoneByDay[day] || {};
      const nextDone = !dayMap[blockId];
      void dbPutScheduleBlock(day, blockId, nextDone);
      return {
        ...prev,
        scheduleDoneByDay: {
          ...prev.scheduleDoneByDay,
          [day]: { ...dayMap, [blockId]: nextDone },
        },
      };
    });
  }, []);

  const handleToggleExamMode = useCallback(() => {
    setState((prev) => {
      if (!prev) return prev;
      const nextMode = !prev.examMode;
      void dbSetMeta('examMode', nextMode);
      return { ...prev, examMode: nextMode };
    });
  }, []);

  const handleSaveReflection = useCallback((day: number, reflection: DailyReflection) => {
    void dbPutReflection(reflection);
    setState((prev) =>
      prev
        ? {
            ...prev,
            reflectionsByDay: { ...prev.reflectionsByDay, [day]: reflection },
          }
        : prev
    );
  }, []);

  const handleAddDistraction = useCallback(
    (entry: Omit<DistractionEntry, 'id' | 'createdAt'>) => {
      const full: DistractionEntry = {
        ...entry,
        id: `dist-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        createdAt: new Date().toISOString(),
      };
      void dbPutDistraction(full);
      setState((prev) =>
        prev
          ? {
              ...prev,
              distractions: [full, ...prev.distractions],
            }
          : prev
      );
    },
    []
  );

  const handleUpdateDistraction = useCallback(
    (id: string, patch: Partial<DistractionEntry>) => {
      void dbUpdateDistraction(id, patch);
      setState((prev) =>
        prev
          ? {
              ...prev,
              distractions: prev.distractions.map((d) => (d.id === id ? { ...d, ...patch } : d)),
            }
          : prev
      );
    },
    []
  );

  const handleDeleteDistraction = useCallback((id: string) => {
    void dbDeleteDistraction(id);
    setState((prev) =>
      prev
        ? {
            ...prev,
            distractions: prev.distractions.filter((d) => d.id !== id),
          }
        : prev
    );
  }, []);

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
      setState((prev) =>
        prev
          ? {
              ...prev,
              pomodoroSessions: [session, ...prev.pomodoroSessions],
            }
          : prev
      );
    },
    []
  );

  const handleToggleMilestone = useCallback((id: string) => {
    setState((prev) => {
      if (!prev) return prev;
      const updated = prev.milestones.map((m) => {
        if (m.id !== id) return m;
        const next = { ...m, completed: !m.completed };
        void dbPutMilestone(next);
        return next;
      });
      return { ...prev, milestones: updated };
    });
  }, []);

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

  const handleImportBackup = useCallback(async (file: File) => {
    const text = await file.text();
    const parsed = JSON.parse(text) as { data?: AppState } & Partial<AppState>;
    const candidate = parsed.data ?? (parsed as AppState);
    if (!candidate || typeof candidate !== 'object' || !candidate.tasksByDay) {
      throw new Error('Missing tasksByDay in backup JSON');
    }
    await dbReplaceAllState(candidate);
    const reloaded = await loadAppStateFromDb();
    setState(reloaded);
  }, []);

  const handleResetAll = useCallback(async () => {
    const fresh = await dbResetToPdfPlan();
    setState(fresh);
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
            &gt; MOUNTING INDEXEDDB (PixelFlowDB)... RESTORING SESSION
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
      />

      <main className="app-shell">
        {activeTab === 'DASHBOARD' && (
          <Dashboard
            state={state}
            onToggleTask={handleToggleTask}
            onToggleScheduleBlock={handleToggleScheduleBlock}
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
            onLogSession={handleLogPomodoro}
            onStatusChange={setSystemStatus}
          />
        )}

        {activeTab === 'HISTORY' && (
          <History
            state={state}
            onSelectDay={handleSelectDay}
            onNavigate={setActiveTab}
            onExportBackup={handleExportBackup}
            onImportBackup={handleImportBackup}
            onResetAll={handleResetAll}
          />
        )}
      </main>
    </>
  );
}

export default App;
