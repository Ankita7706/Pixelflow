import React, { useState } from 'react';
import { AppState, TaskCategory } from '../types';
import { formatMinutes, getAllCategories } from '../utils/storage';
import { PixelClockIcon, PixelPlusIcon } from './PixelIcons';

export type TimerMode = 'WORK' | 'SHORT_BREAK' | 'LONG_BREAK';
export type TimerPreset = '25/5' | '50/10';

interface PomodoroTimerProps {
  state: AppState;
  preset: TimerPreset;
  mode: TimerMode;
  secondsLeft: number;
  running: boolean;
  soundEnabled: boolean;
  lofiEnabled: boolean;
  category: TaskCategory;
  taskTitle: string;
  onSelectPreset: (preset: TimerPreset) => void;
  onSwitchMode: (mode: TimerMode) => void;
  onToggleRunning: () => void;
  onReset: () => void;
  onLogAndNext: () => void;
  onToggleSound: () => void;
  onToggleLofi: () => void;
  onChangeCategory: (category: TaskCategory) => void;
  onChangeTaskTitle: (title: string) => void;
  onAddCategory: (category: string) => void;
}

export const PomodoroTimer: React.FC<PomodoroTimerProps> = ({
  state,
  preset,
  mode,
  secondsLeft,
  running,
  soundEnabled,
  lofiEnabled,
  category,
  taskTitle,
  onSelectPreset,
  onSwitchMode,
  onToggleRunning,
  onReset,
  onLogAndNext,
  onToggleSound,
  onToggleLofi,
  onChangeCategory,
  onChangeTaskTitle,
  onAddCategory,
}) => {
  const day = state.selectedDay || 1;
  const todayTasks = state.tasksByDay[day] || [];
  const categories = getAllCategories(state);

  const [addingNewCat, setAddingNewCat] = useState(categories.length === 0);
  const [newCatName, setNewCatName] = useState('');

  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const ss = String(secondsLeft % 60).padStart(2, '0');

  const todaySessions = state.pomodoroSessions.filter((s) => s.day === day);
  const totalPomoMinutes = todaySessions.reduce((s, p) => s + p.durationMinutes, 0);

  const handleAddCatSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = newCatName.trim().toUpperCase();
    if (!cleaned) return;
    onAddCategory(cleaned);
    onChangeCategory(cleaned);
    setNewCatName('');
    setAddingNewCat(false);
  };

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
              onClick={() => onSelectPreset('25/5')}
            >
              25 / 5 CLASSIC
            </button>
            <button
              type="button"
              className={`brutal-btn ${preset === '50/10' ? 'brutal-btn-active' : 'brutal-btn-ghost'}`}
              onClick={() => onSelectPreset('50/10')}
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
                onClick={() => onSwitchMode(m)}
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

          <div style={{ display: 'flex', justifyContent: 'center', gap: 10, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="brutal-btn brutal-btn-mint"
              onClick={onToggleRunning}
              style={{ minWidth: 120 }}
            >
              {running ? 'PAUSE' : 'START'}
            </button>
            <button type="button" className="brutal-btn brutal-btn-ghost" onClick={onReset}>
              RESET
            </button>
            <button type="button" className="brutal-btn brutal-btn-peach" onClick={onLogAndNext}>
              LOG &amp; NEXT
            </button>
            <button
              type="button"
              className={`brutal-btn ${lofiEnabled ? 'brutal-btn-mint' : 'brutal-btn-coral'}`}
              onClick={onToggleLofi}
              title="Toggle Lofi ambient background music"
            >
              LOFI: {lofiEnabled ? 'ON' : 'OFF'}
            </button>
            <button type="button" className="brutal-btn brutal-btn-ghost" onClick={onToggleSound}>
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
                value={
                  addingNewCat || categories.length === 0
                    ? '__NEW__'
                    : categories.includes(category)
                    ? category
                    : categories[0]
                }
                onChange={(e) => {
                  if (e.target.value === '__NEW__') {
                    setAddingNewCat(true);
                  } else {
                    setAddingNewCat(false);
                    onChangeCategory(e.target.value);
                  }
                }}
              >
                {categories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
                <option value="__NEW__">+ ADD NEW CATEGORY...</option>
              </select>

              {(addingNewCat || categories.length === 0) && (
                <form
                  onSubmit={handleAddCatSubmit}
                  style={{ display: 'flex', gap: 8, marginTop: 8 }}
                >
                  <input
                    type="text"
                    className="brutal-input"
                    placeholder="New category name..."
                    value={newCatName}
                    onChange={(e) => setNewCatName(e.target.value)}
                  />
                  <button type="submit" className="brutal-btn brutal-btn-peach">
                    <PixelPlusIcon size={16} />
                    ADD
                  </button>
                </form>
              )}
            </div>

            <div>
              <label className="font-pixel" style={{ fontSize: 9, display: 'block', marginBottom: 4 }}>
                LINK TO TODAY&apos;S TASK (OPTIONAL)
              </label>
              <select
                className="brutal-select"
                value={taskTitle}
                onChange={(e) => onChangeTaskTitle(e.target.value)}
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
