import React, { useEffect, useState } from 'react';
import { AppState, NavTab, TaskCategory } from '../types';
import {
  calculateStreak,
  formatMinutes,
  formatReadableDate,
  getAllCategories,
  getCalendarDateForDay,
  getDayCompletion,
  getDayForToday,
  getDayInMonth,
  getFocusMinutesForDay,
  getMonthForDay,
} from '../utils/storage';
import {
  PixelBoltIcon,
  PixelChartIcon,
  PixelCheckBoxIcon,
  PixelClockIcon,
  PixelPlusIcon,
  PixelTrashIcon,
} from './PixelIcons';

interface DashboardProps {
  state: AppState;
  onToggleTask: (day: number, taskId: string) => void;
  onAddCustomTask: (day: number, title: string, category: TaskCategory, plannedMinutes: number) => void;
  onDeleteTask: (day: number, taskId: string) => void;
  onAddCategory: (category: string) => void;
  onToggleScheduleBlock: (day: number, blockId: string) => void;
  onAddScheduleBlock: (startTime: string, endTime: string, label: string) => void;
  onDeleteScheduleBlock: (blockId: string) => void;
  onToggleExamMode: () => void;
  onNavigate: (tab: NavTab) => void;
  onSelectDay: (day: number) => void;
}

const METER_COLORS = [
  'var(--accent-peach)',
  'var(--shadow-coral)',
  'var(--accent-mint)',
  'var(--bg-lavender)',
];

export const Dashboard: React.FC<DashboardProps> = ({
  state,
  onToggleTask,
  onAddCustomTask,
  onDeleteTask,
  onAddCategory,
  onToggleScheduleBlock,
  onAddScheduleBlock,
  onDeleteScheduleBlock,
  onToggleExamMode,
  onNavigate,
  onSelectDay,
}) => {
  const categories = getAllCategories(state);
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskCategory, setNewTaskCategory] = useState<TaskCategory>(
    categories.length > 0 ? categories[0] : '__NEW__'
  );
  const [newTaskCatInput, setNewTaskCatInput] = useState('');
  const [newTaskMinutes, setNewTaskMinutes] = useState(45);

  const [schedStart, setSchedStart] = useState('09:00');
  const [schedEnd, setSchedEnd] = useState('10:00');
  const [schedLabel, setSchedLabel] = useState('');
  const [nowMinutes, setNowMinutes] = useState(() => {
    const d = new Date();
    return d.getHours() * 60 + d.getMinutes();
  });

  useEffect(() => {
    const id = setInterval(() => {
      const d = new Date();
      setNowMinutes(d.getHours() * 60 + d.getMinutes());
    }, 30000);
    return () => clearInterval(id);
  }, []);

  const currentDay = state.selectedDay || getDayForToday(state.planStartDate);
  const currentMonth = getMonthForDay(currentDay);
  const dayInMonth = getDayInMonth(currentDay);
  const currentDayDate = formatReadableDate(getCalendarDateForDay(state.planStartDate, currentDay));
  const todayTasks = state.tasksByDay[currentDay] || [];
  const { completed, total, pct } = getDayCompletion(todayTasks);
  const focusMinutes = getFocusMinutesForDay(state, currentDay);
  const streak = calculateStreak(state);
  const scheduleDone = state.scheduleDoneByDay[currentDay] || {};

  // Visual subject progress meters for user-created categories
  const maxDay = Math.max(30, (state.currentMonth || 1) * 30);
  const subjectStats = categories.map((cat, idx) => {
    let done = 0;
    let sum = 0;
    for (let d = 1; d <= maxDay; d++) {
      for (const t of state.tasksByDay[d] || []) {
        if (t.category === cat) {
          sum++;
          if (t.completed) done++;
        }
      }
    }
    return {
      cat,
      color: METER_COLORS[idx % METER_COLORS.length],
      done,
      sum,
      pct: sum > 0 ? Math.round((done / sum) * 100) : 0,
    };
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
      {/* Compact Visual Welcome Banner */}
      <section className="brutal-card-peach">
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 14,
          }}
        >
          <div>
            <div className="font-pixel heading-flicker" style={{ fontSize: 18, marginBottom: 6 }}>
              GOOD DAY, STUDENT!<span className="cursor-blink">_</span>
            </div>
            <div style={{ fontSize: 22, marginBottom: 10 }}>
              &ldquo;One task at a time. One day at a time.&rdquo;
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              <span className="brutal-panel" style={{ padding: '4px 10px' }}>
                {currentDayDate}
              </span>
              <span className="brutal-panel" style={{ padding: '4px 10px', background: 'var(--accent-mint)' }}>
                <strong>{currentMonth > 1 ? `M${currentMonth} ` : ''}DAY {dayInMonth}/30</strong>
              </span>
              <span className="brutal-panel" style={{ padding: '4px 10px' }}>
                <strong>{pct}%</strong> TODAY
              </span>
              <span className="brutal-panel" style={{ padding: '4px 10px', background: 'var(--shadow-coral)' }}>
                <strong>{streak}D</strong> STREAK
              </span>
            </div>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'center' }}>
            <button
              type="button"
              onClick={onToggleExamMode}
              className={`brutal-btn ${state.examMode ? 'brutal-btn-coral' : 'brutal-btn-ghost'}`}
            >
              EXAM MODE: {state.examMode ? 'ON' : 'OFF'}
            </button>
            <button
              type="button"
              className="brutal-btn brutal-btn-mint"
              onClick={() => {
                onSelectDay(currentDay);
                onNavigate('DAILY PLAN');
              }}
            >
              MISSIONS &rarr;
            </button>
            <button
              type="button"
              className="brutal-btn brutal-btn-ghost"
              onClick={() => onNavigate('POMODORO')}
            >
              POMODORO
            </button>
          </div>
        </div>
      </section>

      {/* 4 Bold Stat Cards */}
      <section className="grid-4">
        <div className="brutal-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <span className="font-pixel" style={{ fontSize: 9 }}>
              TASKS COMPLETED
            </span>
            <PixelCheckBoxIcon size={24} checked />
          </div>
          <div className="font-pixel" style={{ fontSize: 24 }}>
            {completed}/{total}
          </div>
        </div>

        <div className="brutal-card-mint">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <span className="font-pixel" style={{ fontSize: 9 }}>
              DAILY PRODUCTIVITY
            </span>
            <PixelChartIcon size={24} />
          </div>
          <div className="font-pixel" style={{ fontSize: 24 }}>
            {pct}%
          </div>
        </div>

        <div className="brutal-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <span className="font-pixel" style={{ fontSize: 9 }}>
              FOCUS TIME
            </span>
            <PixelClockIcon size={24} />
          </div>
          <div className="font-pixel" style={{ fontSize: 24 }}>
            {formatMinutes(focusMinutes)}
          </div>
        </div>

        <div className="brutal-card-peach">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <span className="font-pixel" style={{ fontSize: 9 }}>
              CURRENT STREAK
            </span>
            <PixelBoltIcon size={24} />
          </div>
          <div className="font-pixel" style={{ fontSize: 24 }}>
            {streak}D
          </div>
        </div>
      </section>

      {/* Segmented Pixel Progress + 4 Subject Meters */}
      <section className="brutal-card">
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 10,
          }}
        >
          <span className="font-pixel" style={{ fontSize: 13 }}>
            DAILY PROGRESS: {pct}%
          </span>
          <span className="font-pixel" style={{ fontSize: 10 }}>
            [{completed}/{total}]
          </span>
        </div>
        <div
          className="pixel-progress-track"
          role="progressbar"
          aria-valuenow={pct}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div className="pixel-progress-fill" style={{ width: `${pct}%` }} />
        </div>

        {/* Category Visual Meters (if any categories added) */}
        {subjectStats.length > 0 && (
          <div className="grid-4" style={{ marginTop: 14, gap: 12 }}>
            {subjectStats.map((s) => (
              <div key={s.cat} className="brutal-panel" style={{ padding: 10 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                  <span className={`cat-badge cat-${s.cat}`}>{s.cat}</span>
                  <strong>{s.pct}%</strong>
                </div>
                <div className="mini-bar-track">
                  <div
                    className="mini-bar-fill"
                    style={{ width: `${s.pct}%`, backgroundColor: s.color }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Visual Schedule & Quick Missions */}
      <section className="grid-2">
        <div className="brutal-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <h2 className="font-pixel" style={{ fontSize: 13, margin: 0 }}>
              TODAY&apos;S SCHEDULE
            </h2>
            <span className="cat-badge cat-EXAMS">
              {currentDay % 7 === 0 ? 'SUNDAY' : 'MON-SAT'}
            </span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {state.customScheduleBlocks.length === 0 ? (
              <div className="brutal-panel" style={{ padding: 14, textAlign: 'center' }}>
                No schedule blocks yet. Add your own time blocks below!
              </div>
            ) : (
              state.customScheduleBlocks.map((block) => {
                const isCurrent =
                  nowMinutes >= block.startMinutes && nowMinutes <= block.endMinutes;
                const isDone = Boolean(scheduleDone[block.id]);

                return (
                  <div
                    key={block.id}
                    onClick={() => onToggleScheduleBlock(currentDay, block.id)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: 10,
                      padding: '8px 10px',
                      border: isCurrent ? '4px solid var(--ink)' : '2px solid var(--ink)',
                      backgroundColor: isDone
                        ? 'var(--accent-mint)'
                        : isCurrent
                        ? 'var(--accent-peach)'
                        : 'var(--bg-white)',
                      boxShadow: isCurrent ? '5px 5px 0 var(--ink)' : '3px 3px 0 var(--ink)',
                      cursor: 'pointer',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <PixelCheckBoxIcon size={18} checked={isDone} />
                      <span
                        style={{
                          background: 'var(--ink)',
                          color: 'var(--bg-white)',
                          padding: '1px 6px',
                          fontSize: 17,
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {block.timeRange}
                      </span>
                      <span
                        style={{
                          textDecoration: isDone ? 'line-through' : 'none',
                          fontSize: 19,
                          fontWeight: isCurrent ? 'bold' : 'normal',
                        }}
                      >
                        {block.label}
                      </span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      {isCurrent && (
                        <span
                          className="font-pixel"
                          style={{
                            fontSize: 8,
                            background: 'var(--shadow-coral)',
                            border: '2px solid var(--ink)',
                            padding: '2px 5px',
                          }}
                        >
                          NOW
                        </span>
                      )}
                      <button
                        type="button"
                        className="brutal-btn brutal-btn-coral"
                        style={{ padding: '3px 6px' }}
                        title="Delete schedule block"
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteScheduleBlock(block.id);
                        }}
                      >
                        <PixelTrashIcon size={14} />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!schedLabel.trim()) return;
              onAddScheduleBlock(schedStart, schedEnd, schedLabel.trim());
              setSchedLabel('');
            }}
            style={{
              marginTop: 14,
              paddingTop: 12,
              borderTop: '2px dashed var(--ink)',
              display: 'flex',
              flexWrap: 'wrap',
              gap: 8,
              alignItems: 'center',
            }}
          >
            <input
              type="time"
              className="brutal-input"
              style={{ width: 'auto' }}
              value={schedStart}
              onChange={(e) => setSchedStart(e.target.value)}
              required
            />
            <input
              type="time"
              className="brutal-input"
              style={{ width: 'auto' }}
              value={schedEnd}
              onChange={(e) => setSchedEnd(e.target.value)}
              required
            />
            <input
              type="text"
              className="brutal-input"
              style={{ flex: 1, minWidth: 130 }}
              placeholder="Block name..."
              value={schedLabel}
              onChange={(e) => setSchedLabel(e.target.value)}
              required
            />
            <button type="submit" className="brutal-btn brutal-btn-mint" style={{ padding: '7px 12px' }}>
              <PixelPlusIcon size={16} />
              ADD
            </button>
          </form>
        </div>

        <div className="brutal-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <h2 className="font-pixel" style={{ fontSize: 13, margin: 0 }}>
              DAY {currentDay} MISSIONS
            </h2>
            <button
              type="button"
              className="brutal-btn brutal-btn-ghost"
              style={{ padding: '4px 8px', fontSize: 17 }}
              onClick={() => onNavigate('DAILY PLAN')}
            >
              OPEN SHEET &rarr;
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {todayTasks.length === 0 ? (
              <div className="brutal-panel" style={{ padding: 14, textAlign: 'center' }}>
                No tasks for Day {dayInMonth} yet. Add your first task below!
              </div>
            ) : (
              todayTasks.map((task) => (
                <div
                  key={task.id}
                  onClick={() => onToggleTask(currentDay, task.id)}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 10,
                    padding: '10px',
                    border: '3px solid var(--ink)',
                    backgroundColor: task.completed ? 'var(--accent-mint)' : 'var(--bg-white)',
                    boxShadow: '4px 4px 0 var(--ink)',
                    cursor: 'pointer',
                  }}
                >
                  <PixelCheckBoxIcon size={22} checked={task.completed} />
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, marginBottom: 3 }}>
                      <span className={`cat-badge cat-${task.category}`}>{task.category}</span>
                      <span style={{ fontSize: 17, color: 'var(--ink-muted)' }}>
                        {task.plannedMinutes}m
                      </span>
                    </div>
                    <div
                      style={{
                        fontSize: 20,
                        textDecoration: task.completed ? 'line-through' : 'none',
                      }}
                    >
                      {task.title}
                    </div>
                  </div>
                  <button
                    type="button"
                    className="brutal-btn brutal-btn-coral"
                    style={{ padding: '4px 8px' }}
                    title="Delete task"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteTask(currentDay, task.id);
                    }}
                  >
                    <PixelTrashIcon size={16} />
                  </button>
                </div>
              ))
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!newTaskTitle.trim()) return;
              let chosenCat = newTaskCategory;
              if (newTaskCategory === '__NEW__' || categories.length === 0) {
                const cleaned = newTaskCatInput.trim().toUpperCase();
                chosenCat = cleaned || 'GENERAL';
                if (cleaned && !categories.includes(cleaned)) {
                  onAddCategory(cleaned);
                }
                setNewTaskCategory(chosenCat);
                setNewTaskCatInput('');
              }
              onAddCustomTask(
                currentDay,
                newTaskTitle.trim(),
                chosenCat,
                Math.max(5, Number(newTaskMinutes) || 30)
              );
              setNewTaskTitle('');
              setNewTaskMinutes(45);
            }}
            style={{
              marginTop: 14,
              paddingTop: 12,
              borderTop: '2px dashed var(--ink)',
              display: 'flex',
              flexWrap: 'wrap',
              gap: 8,
              alignItems: 'center',
            }}
          >
            <input
              type="text"
              className="brutal-input"
              style={{ flex: 2, minWidth: 150 }}
              placeholder="Add new task..."
              value={newTaskTitle}
              onChange={(e) => setNewTaskTitle(e.target.value)}
              required
            />
            <select
              className="brutal-select"
              style={{ width: 'auto', minWidth: 130 }}
              value={
                newTaskCategory === '__NEW__' || categories.length === 0
                  ? '__NEW__'
                  : categories.includes(newTaskCategory)
                  ? newTaskCategory
                  : categories[0]
              }
              onChange={(e) => setNewTaskCategory(e.target.value)}
            >
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
              <option value="__NEW__">+ NEW CATEGORY...</option>
            </select>
            {(newTaskCategory === '__NEW__' || categories.length === 0) && (
              <input
                type="text"
                className="brutal-input"
                style={{ width: 140 }}
                placeholder="Category name..."
                value={newTaskCatInput}
                onChange={(e) => setNewTaskCatInput(e.target.value)}
              />
            )}
            <input
              type="number"
              min={5}
              max={480}
              className="brutal-input"
              style={{ width: 76 }}
              value={newTaskMinutes}
              onChange={(e) => setNewTaskMinutes(Number(e.target.value))}
              title="Planned minutes"
            />
            <button type="submit" className="brutal-btn brutal-btn-mint" style={{ padding: '7px 12px' }}>
              <PixelPlusIcon size={16} />
              ADD
            </button>
          </form>
        </div>
      </section>
    </div>
  );
};
