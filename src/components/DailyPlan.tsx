import React, { useState } from 'react';
import { AppState, DailyReflection, DistractionEntry, StudyTask, TaskCategory } from '../types';
import {
  formatReadableDate,
  getCalendarDateForDay,
  getDayCompletion,
  getDayForToday,
} from '../utils/storage';
import { DistractionLog } from './DistractionLog';
import { PixelCheckBoxIcon, PixelPlusIcon, PixelTrashIcon } from './PixelIcons';

const CATEGORIES: TaskCategory[] = ['EXAMS', 'CYBERSECURITY', 'DSA', 'FLASK'];

interface DailyPlanProps {
  state: AppState;
  onSelectDay: (day: number) => void;
  onSetStartDate: (iso: string) => void;
  onToggleTask: (day: number, taskId: string) => void;
  onUpdateTask: (day: number, taskId: string, patch: Partial<StudyTask>) => void;
  onAddCustomTask: (day: number, title: string, category: TaskCategory, plannedMinutes: number) => void;
  onDeleteTask: (day: number, taskId: string) => void;
  onSaveReflection: (day: number, reflection: DailyReflection) => void;
  onAddDistraction: (entry: Omit<DistractionEntry, 'id' | 'createdAt'>) => void;
  onUpdateDistraction: (id: string, patch: Partial<DistractionEntry>) => void;
  onDeleteDistraction: (id: string) => void;
}

export const DailyPlan: React.FC<DailyPlanProps> = ({
  state,
  onSelectDay,
  onSetStartDate,
  onToggleTask,
  onUpdateTask,
  onAddCustomTask,
  onDeleteTask,
  onSaveReflection,
  onAddDistraction,
  onUpdateDistraction,
  onDeleteDistraction,
}) => {
  const day = state.selectedDay;
  const tasks = state.tasksByDay[day] || [];
  const { completed, total, pct } = getDayCompletion(tasks);
  const unfinishedCount = total - completed;
  const dateISO = getCalendarDateForDay(state.planStartDate, day);
  const readableDate = formatReadableDate(dateISO);

  const [categoryFilter, setCategoryFilter] = useState<'ALL' | TaskCategory>('ALL');
  const [unfinishedOnly, setUnfinishedOnly] = useState(false);

  const [newTitle, setNewTitle] = useState('');
  const [newCategory, setNewCategory] = useState<TaskCategory>('EXAMS');
  const [newPlanned, setNewPlanned] = useState(45);

  const reflection: DailyReflection = state.reflectionsByDay[day] || {
    day,
    accomplished: '',
    struggled: '',
    improve: '',
  };

  const visibleTasks = tasks.filter((t) => {
    if (categoryFilter !== 'ALL' && t.category !== categoryFilter) return false;
    if (unfinishedOnly && t.completed) return false;
    return true;
  });

  const handleAddTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    onAddCustomTask(day, newTitle.trim(), newCategory, Math.max(5, Number(newPlanned) || 30));
    setNewTitle('');
    setNewPlanned(45);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
      {/* Header & Date Navigation */}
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
            <h1 className="font-pixel heading-flicker" style={{ fontSize: 17, margin: '0 0 8px' }}>
              DAILY MISSION LOG — DAY {day} OF 30
            </h1>
            <div style={{ fontSize: 21 }}>
              DATE: <strong>{readableDate}</strong> ({dateISO}) &bull;{' '}
              <strong>{pct}% COMPLETE</strong> ({unfinishedCount} unfinished)
            </div>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
            <button
              type="button"
              className="brutal-btn brutal-btn-ghost"
              disabled={day <= 1}
              style={{ opacity: day <= 1 ? 0.5 : 1 }}
              onClick={() => onSelectDay(Math.max(1, day - 1))}
            >
              &larr; PREV DAY
            </button>
            <button
              type="button"
              className="brutal-btn brutal-btn-mint"
              onClick={() => onSelectDay(getDayForToday(state.planStartDate))}
            >
              CURRENT DAY
            </button>
            <button
              type="button"
              className="brutal-btn brutal-btn-ghost"
              disabled={day >= 30}
              style={{ opacity: day >= 30 ? 0.5 : 1 }}
              onClick={() => onSelectDay(Math.min(30, day + 1))}
            >
              NEXT DAY &rarr;
            </button>
          </div>
        </div>

        {/* Day & Calendar Controls */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: 12,
            marginTop: 14,
            alignItems: 'center',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <label className="font-pixel" style={{ fontSize: 9 }}>
              JUMP TO DAY:
            </label>
            <select
              className="brutal-select"
              style={{ width: 'auto' }}
              value={day}
              onChange={(e) => onSelectDay(Number(e.target.value))}
            >
              {Array.from({ length: 30 }, (_, i) => i + 1).map((d) => (
                <option key={d} value={d}>
                  Day {d} ({getCalendarDateForDay(state.planStartDate, d)})
                  {d % 7 === 0 ? ' [Sun]' : ''}
                </option>
              ))}
            </select>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <label className="font-pixel" style={{ fontSize: 9 }}>
              PLAN DAY 1 START:
            </label>
            <input
              type="date"
              className="brutal-input"
              style={{ width: 'auto' }}
              value={state.planStartDate}
              onChange={(e) => e.target.value && onSetStartDate(e.target.value)}
            />
          </div>
        </div>

        <div className="pixel-progress-track" style={{ marginTop: 14 }}>
          <div className="pixel-progress-fill" style={{ width: `${pct}%` }} />
        </div>
      </section>

      {/* Filters & Unfinished Summary */}
      <section
        className="brutal-card"
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 10,
          padding: 14,
        }}
      >
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {(['ALL', ...CATEGORIES] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`brutal-btn ${
                categoryFilter === cat ? 'brutal-btn-active' : 'brutal-btn-ghost'
              }`}
              style={{ padding: '6px 10px', fontSize: 18 }}
            >
              {cat}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setUnfinishedOnly((v) => !v)}
          className={`brutal-btn ${unfinishedOnly ? 'brutal-btn-coral' : 'brutal-btn-ghost'}`}
          style={{ padding: '6px 12px', fontSize: 18 }}
        >
          {unfinishedOnly ? `SHOWING UNFINISHED (${unfinishedCount})` : `UNFINISHED ONLY (${unfinishedCount})`}
        </button>
      </section>

      {/* Interactive Task Spreadsheet Table */}
      <div className="brutal-table-wrap">
        <table className="brutal-table">
          <thead>
            <tr>
              <th style={{ width: 64 }}>Done</th>
              <th>Task (Click to Edit)</th>
              <th style={{ width: 150 }}>Category</th>
              <th style={{ width: 120 }}>Planned</th>
              <th style={{ width: 130 }}>Actual (min)</th>
              <th>Notes</th>
              <th style={{ width: 70 }}>Del</th>
            </tr>
          </thead>
          <tbody>
            {visibleTasks.length === 0 ? (
              <tr>
                <td colSpan={7} style={{ textAlign: 'center', padding: 20 }}>
                  {unfinishedOnly
                    ? 'All tasks in this filter are completed!'
                    : 'No tasks match this filter.'}
                </td>
              </tr>
            ) : (
              visibleTasks.map((task) => (
                <tr key={task.id} className={task.completed ? 'row-completed' : ''}>
                  <td style={{ textAlign: 'center' }}>
                    <button
                      type="button"
                      onClick={() => onToggleTask(day, task.id)}
                      aria-label={`Toggle ${task.title}`}
                      style={{
                        background: 'transparent',
                        border: 'none',
                        cursor: 'pointer',
                        color: 'var(--ink)',
                        padding: 2,
                      }}
                    >
                      <PixelCheckBoxIcon size={24} checked={task.completed} />
                    </button>
                  </td>
                  <td>
                    <input
                      type="text"
                      className="brutal-input"
                      value={task.title}
                      onChange={(e) => onUpdateTask(day, task.id, { title: e.target.value })}
                      style={{
                        border: '1px dashed transparent',
                        background: 'transparent',
                        textDecoration: task.completed ? 'line-through' : 'none',
                        fontWeight: task.completed ? 'normal' : 'bold',
                      }}
                    />
                  </td>
                  <td>
                    <span className={`cat-badge cat-${task.category}`}>{task.category}</span>
                  </td>
                  <td style={{ whiteSpace: 'nowrap' }}>{task.plannedMinutes} min</td>
                  <td>
                    <input
                      type="number"
                      min={0}
                      max={600}
                      className="brutal-input"
                      style={{ width: 90 }}
                      value={task.actualMinutes}
                      onChange={(e) =>
                        onUpdateTask(day, task.id, {
                          actualMinutes: Math.max(0, Number(e.target.value) || 0),
                        })
                      }
                    />
                  </td>
                  <td>
                    <input
                      type="text"
                      className="brutal-input"
                      placeholder="Add notes..."
                      value={task.notes}
                      onChange={(e) => onUpdateTask(day, task.id, { notes: e.target.value })}
                    />
                  </td>
                  <td style={{ textAlign: 'center' }}>
                    {task.isCustom ? (
                      <button
                        type="button"
                        className="brutal-btn brutal-btn-coral"
                        style={{ padding: '4px 8px' }}
                        title="Delete custom task"
                        onClick={() => onDeleteTask(day, task.id)}
                      >
                        <PixelTrashIcon size={16} />
                      </button>
                    ) : (
                      <span style={{ fontSize: 15, color: 'var(--ink-muted)' }}>PLAN</span>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Add Custom Task */}
      <form onSubmit={handleAddTask} className="brutal-card">
        <div className="font-pixel" style={{ fontSize: 11, marginBottom: 12 }}>
          + ADD CUSTOM TASK TO DAY {day}
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'flex-end' }}>
          <div style={{ flex: 2, minWidth: 220 }}>
            <label className="font-pixel" style={{ fontSize: 9, display: 'block', marginBottom: 4 }}>
              TASK NAME
            </label>
            <input
              type="text"
              className="brutal-input"
              placeholder="e.g. Revise OSI Model flashcards"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              required
            />
          </div>
          <div style={{ minWidth: 170 }}>
            <label className="font-pixel" style={{ fontSize: 9, display: 'block', marginBottom: 4 }}>
              CATEGORY
            </label>
            <select
              className="brutal-select"
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value as TaskCategory)}
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div style={{ width: 140 }}>
            <label className="font-pixel" style={{ fontSize: 9, display: 'block', marginBottom: 4 }}>
              PLANNED (MIN)
            </label>
            <input
              type="number"
              min={5}
              max={480}
              className="brutal-input"
              value={newPlanned}
              onChange={(e) => setNewPlanned(Number(e.target.value))}
            />
          </div>
          <button type="submit" className="brutal-btn brutal-btn-mint">
            <PixelPlusIcon size={16} />
            ADD TASK
          </button>
        </div>
      </form>

      {/* Daily Reflection */}
      <section className="brutal-card-mint">
        <h2 className="font-pixel" style={{ fontSize: 13, margin: '0 0 12px' }}>
          DAILY REFLECTION — DAY {day} ({dateISO})
        </h2>
        <div className="grid-3">
          <div>
            <label className="font-pixel" style={{ fontSize: 9, display: 'block', marginBottom: 6 }}>
              ACCOMPLISHED TODAY
            </label>
            <textarea
              rows={2}
              className="brutal-textarea"
              placeholder="Wins & finished items..."
              value={reflection.accomplished}
              onChange={(e) =>
                onSaveReflection(day, { ...reflection, accomplished: e.target.value })
              }
            />
          </div>
          <div>
            <label className="font-pixel" style={{ fontSize: 9, display: 'block', marginBottom: 6 }}>
              STRUGGLED WITH
            </label>
            <textarea
              rows={2}
              className="brutal-textarea"
              placeholder="Blockers or tough topics..."
              value={reflection.struggled}
              onChange={(e) =>
                onSaveReflection(day, { ...reflection, struggled: e.target.value })
              }
            />
          </div>
          <div>
            <label className="font-pixel" style={{ fontSize: 9, display: 'block', marginBottom: 6 }}>
              IMPROVE TOMORROW
            </label>
            <textarea
              rows={2}
              className="brutal-textarea"
              placeholder="Next adjustment..."
              value={reflection.improve}
              onChange={(e) =>
                onSaveReflection(day, { ...reflection, improve: e.target.value })
              }
            />
          </div>
        </div>
      </section>

      {/* Distraction Log */}
      <DistractionLog
        day={day}
        entries={state.distractions}
        onAdd={onAddDistraction}
        onUpdate={onUpdateDistraction}
        onDelete={onDeleteDistraction}
      />
    </div>
  );
};
