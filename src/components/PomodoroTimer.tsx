import React, { useEffect, useRef, useState } from 'react';
import { AppState, TaskCategory } from '../types';
import { formatMinutes, getAllCategories } from '../utils/storage';
import { PixelClockIcon } from './PixelIcons';

type TimerMode = 'WORK' | 'SHORT_BREAK' | 'LONG_BREAK';

interface PomodoroTimerProps {
  state: AppState;
  onLogSession: (day: number, category: TaskCategory, durationMinutes: number, taskTitle?: string) => void;
  onStatusChange: (status: 'PRODUCTIVE' | 'FOCUSING' | 'ON BREAK') => void;
}

function playRetroBeep() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const notes = [523.25, 659.25, 783.99];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.08, ctx.currentTime + idx * 0.14);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + idx * 0.14 + 0.12);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(ctx.currentTime + idx * 0.14);
      osc.stop(ctx.currentTime + idx * 0.14 + 0.13);
    });
  } catch {
    // Ignore audio errors
  }
}

export const PomodoroTimer: React.FC<PomodoroTimerProps> = ({
  state,
  onLogSession,
  onStatusChange,
}) => {
  const [preset, setPreset] = useState<'25/5' | '50/10'>('25/5');
  const [mode, setMode] = useState<TimerMode>('WORK');
  const [secondsLeft, setSecondsLeft] = useState(25 * 60);
  const [running, setRunning] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [category, setCategory] = useState<TaskCategory>('GENERAL');
  const [taskTitle, setTaskTitle] = useState('');

  const day = state.selectedDay || 1;
  const todayTasks = state.tasksByDay[day] || [];
  const categories = getAllCategories(state);
  const selectableCategories = categories.length > 0 ? categories : ['GENERAL'];

  const getDurationForMode = (m: TimerMode, p: '25/5' | '50/10') => {
    if (m === 'WORK') return p === '50/10' ? 50 : 25;
    if (m === 'SHORT_BREAK') return p === '50/10' ? 10 : 5;
    return 15;
  };

  const completedRef = useRef(false);

  useEffect(() => {
    if (!running) {
      onStatusChange('PRODUCTIVE');
    } else if (mode === 'WORK') {
      onStatusChange('FOCUSING');
    } else {
      onStatusChange('ON BREAK');
    }
  }, [running, mode, onStatusChange]);

  useEffect(() => {
    if (!running) return;
    completedRef.current = false;
    const id = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(id);
          setRunning(false);
          if (!completedRef.current) {
            completedRef.current = true;
            if (soundEnabled) playRetroBeep();
            if (mode === 'WORK') {
              onLogSession(day, category, getDurationForMode('WORK', preset), taskTitle || undefined);
            }
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [running, mode, day, category, preset, taskTitle, soundEnabled, onLogSession]);

  const switchMode = (newMode: TimerMode, newPreset = preset) => {
    setRunning(false);
    setMode(newMode);
    setSecondsLeft(getDurationForMode(newMode, newPreset) * 60);
  };

  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const ss = String(secondsLeft % 60).padStart(2, '0');

  const todaySessions = state.pomodoroSessions.filter((s) => s.day === day);
  const totalPomoMinutes = todaySessions.reduce((s, p) => s + p.durationMinutes, 0);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
      <section className="brutal-card-peach">
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 12,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <PixelClockIcon size={24} />
            <h1 className="font-pixel heading-flicker" style={{ fontSize: 17, margin: 0 }}>
              POMODORO FOCUS TERMINAL
            </h1>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button
              type="button"
              className={`brutal-btn ${preset === '25/5' ? 'brutal-btn-active' : 'brutal-btn-ghost'}`}
              onClick={() => {
                setPreset('25/5');
                switchMode(mode, '25/5');
              }}
            >
              25 / 5 CLASSIC
            </button>
            <button
              type="button"
              className={`brutal-btn ${preset === '50/10' ? 'brutal-btn-active' : 'brutal-btn-ghost'}`}
              onClick={() => {
                setPreset('50/10');
                switchMode(mode, '50/10');
              }}
            >
              50 / 10 DEEP BLOCK
            </button>
          </div>
        </div>
      </section>

      <section className="grid-2">
        {/* Timer Display */}
        <div className="brutal-card" style={{ textAlign: 'center' }}>
          <div style={{ display: 'flex', justifyContent: 'center', gap: 8, marginBottom: 18, flexWrap: 'wrap' }}>
            {(['WORK', 'SHORT_BREAK', 'LONG_BREAK'] as TimerMode[]).map((m) => (
              <button
                key={m}
                type="button"
                className={`brutal-btn ${mode === m ? 'brutal-btn-active' : 'brutal-btn-ghost'}`}
                onClick={() => switchMode(m)}
              >
                {m.replace('_', ' ')}
              </button>
            ))}
          </div>

          <div
            className="brutal-panel"
            style={{
              padding: '28px 16px',
              marginBottom: 18,
              backgroundColor: mode === 'WORK' ? 'var(--bg-white)' : 'var(--accent-mint)',
            }}
          >
            <div className="font-pixel" style={{ fontSize: 11, marginBottom: 10 }}>
              {mode === 'WORK' ? 'FOCUS SESSION' : 'RECOVERY BREAK'}
            </div>
            <div className="font-pixel" style={{ fontSize: 52, letterSpacing: 4 }}>
              {mm}:{ss}
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'center', gap: 12, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="brutal-btn brutal-btn-mint"
              onClick={() => setRunning((r) => !r)}
              style={{ minWidth: 130 }}
            >
              {running ? 'PAUSE' : 'START'}
            </button>
            <button
              type="button"
              className="brutal-btn brutal-btn-ghost"
              onClick={() => switchMode(mode)}
            >
              RESET
            </button>
            <button
              type="button"
              className="brutal-btn brutal-btn-peach"
              onClick={() => {
                if (mode === 'WORK') {
                  const elapsed = Math.max(
                    1,
                    getDurationForMode('WORK', preset) - Math.floor(secondsLeft / 60)
                  );
                  onLogSession(day, category, elapsed, taskTitle || undefined);
                  switchMode('SHORT_BREAK');
                } else {
                  switchMode('WORK');
                }
              }}
            >
              LOG &amp; NEXT
            </button>
            <button
              type="button"
              className="brutal-btn brutal-btn-ghost"
              onClick={() => setSoundEnabled((s) => !s)}
            >
              SFX: {soundEnabled ? 'ON' : 'OFF'}
            </button>
          </div>
        </div>

        {/* Session Target & Today's Log */}
        <div className="brutal-card">
          <h2 className="font-pixel" style={{ fontSize: 13, margin: '0 0 12px' }}>
            SESSION TARGET (DAY {day})
          </h2>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 18 }}>
            <div>
              <label className="font-pixel" style={{ fontSize: 9, display: 'block', marginBottom: 4 }}>
                SUBJECT CATEGORY
              </label>
              <select
                className="brutal-select"
                value={selectableCategories.includes(category) ? category : selectableCategories[0]}
                onChange={(e) => setCategory(e.target.value as TaskCategory)}
              >
                {selectableCategories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="font-pixel" style={{ fontSize: 9, display: 'block', marginBottom: 4 }}>
                LINK TO TODAY&apos;S TASK (OPTIONAL)
              </label>
              <select
                className="brutal-select"
                value={taskTitle}
                onChange={(e) => setTaskTitle(e.target.value)}
              >
                <option value="">-- General {category} focus --</option>
                {todayTasks.map((t) => (
                  <option key={t.id} value={t.title}>
                    [{t.category}] {t.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="brutal-panel" style={{ padding: 12, background: 'var(--bg-lavender)' }}>
            <div className="font-pixel" style={{ fontSize: 10, marginBottom: 8 }}>
              TODAY&apos;S COMPLETED POMODOROS: {todaySessions.length} ({formatMinutes(totalPomoMinutes)})
            </div>
            {todaySessions.length === 0 ? (
              <div style={{ fontSize: 18 }}>No completed sessions yet today. Hit START!</div>
            ) : (
              <ul style={{ margin: 0, paddingLeft: 20 }}>
                {todaySessions.map((s) => (
                  <li key={s.id} style={{ marginBottom: 4 }}>
                    <strong>{s.durationMinutes}m</strong> [{s.category}] {s.taskTitle || 'Focus block'}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};
