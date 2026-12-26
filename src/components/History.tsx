import React, { useRef, useState } from 'react';
import { GITHUB_PORTFOLIO_CHECKLIST, SKILLS_CHECK_DAY_30 } from '../data/studyPlan';
import { AppState, NavTab } from '../types';
import {
  formatMinutes,
  getCalendarDateForDay,
  getDayCompletion,
  getDayInMonth,
  getFocusMinutesForDay,
  getMonthForDay,
} from '../utils/storage';

interface HistoryProps {
  state: AppState;
  onSelectDay: (day: number) => void;
  onNavigate: (tab: NavTab) => void;
  onExtendNextMonth: () => void;
  onExportBackup: () => void;
  onImportBackup: (file: File) => Promise<void>;
  onResetAll: () => void;
}

export const History: React.FC<HistoryProps> = ({
  state,
  onSelectDay,
  onNavigate,
  onExtendNextMonth,
  onExportBackup,
  onImportBackup,
  onResetAll,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [backupMessage, setBackupMessage] = useState<string | null>(null);
  const activeMonth = getMonthForDay(state.selectedDay);
  const monthStartDay = (activeMonth - 1) * 30 + 1;
  const maxAvailableDay = Math.max(30, (state.currentMonth || 1) * 30);
  const days = Array.from({ length: 30 }, (_, i) => monthStartDay + i);
  const allDays = Array.from({ length: maxAvailableDay }, (_, i) => i + 1);
  const savedReflections = allDays
    .map((d) => state.reflectionsByDay[d])
    .filter((r) => r && (r.accomplished || r.struggled || r.improve));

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
          <div>
            <h1 className="font-pixel heading-flicker" style={{ fontSize: 17, margin: '0 0 6px' }}>
              30-DAY ARCHIVE &amp; PLAN REFERENCE
            </h1>
            <div style={{ fontSize: 20 }}>
              Click any day below to open and edit that day&apos;s Daily Mission Log.
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
            <button
              type="button"
              className="brutal-btn brutal-btn-mint"
              onClick={() => {
                onExportBackup();
                setBackupMessage('JSON backup exported from IndexedDB.');
              }}
            >
              EXPORT JSON BACKUP
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              style={{ display: 'none' }}
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                try {
                  await onImportBackup(file);
                  setBackupMessage(`Restored backup from "${file.name}" into IndexedDB.`);
                } catch (err) {
                  setBackupMessage(
                    err instanceof Error ? `Import failed: ${err.message}` : 'Import failed: invalid JSON.'
                  );
                } finally {
                  e.target.value = '';
                }
              }}
            />
            <button
              type="button"
              className="brutal-btn brutal-btn-ghost"
              onClick={() => fileInputRef.current?.click()}
            >
              IMPORT JSON BACKUP
            </button>
            <button
              type="button"
              className="brutal-btn brutal-btn-coral"
              onClick={() => {
                if (window.confirm('Reset all progress, custom tasks, reflections, and logs?')) {
                  onResetAll();
                  setBackupMessage('Reset complete. Fresh 30-day PDF plan stored in IndexedDB.');
                }
              }}
            >
              RESET ALL DATA
            </button>
          </div>
        </div>
        {backupMessage && (
          <div
            className="brutal-panel"
            style={{ marginTop: 12, padding: '6px 10px', background: 'var(--accent-mint)' }}
          >
            {backupMessage}
          </div>
        )}
      </section>

      {/* 30-Day Grid */}
      <section className="brutal-card">
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 10,
            marginBottom: 14,
          }}
        >
          <h2 className="font-pixel" style={{ fontSize: 13, margin: 0 }}>
            MONTH {activeMonth} — 30-DAY MISSION MATRIX
          </h2>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {activeMonth > 1 && (
              <button
                type="button"
                className="brutal-btn brutal-btn-ghost"
                style={{ padding: '4px 10px', fontSize: 17 }}
                onClick={() => onSelectDay((activeMonth - 2) * 30 + 1)}
              >
                &larr; MONTH {activeMonth - 1}
              </button>
            )}
            {activeMonth * 30 < maxAvailableDay ? (
              <button
                type="button"
                className="brutal-btn brutal-btn-ghost"
                style={{ padding: '4px 10px', fontSize: 17 }}
                onClick={() => onSelectDay(activeMonth * 30 + 1)}
              >
                MONTH {activeMonth + 1} &rarr;
              </button>
            ) : (
              <button
                type="button"
                className="brutal-btn brutal-btn-mint"
                style={{ padding: '4px 10px', fontSize: 17 }}
                onClick={onExtendNextMonth}
              >
                + EXTEND MONTH {activeMonth + 1}
              </button>
            )}
          </div>
        </div>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(175px, 1fr))',
            gap: 12,
          }}
        >
          {days.map((d) => {
            const { completed, total, pct } = getDayCompletion(state.tasksByDay[d] || []);
            const focus = getFocusMinutesForDay(state, d);
            const dateStr = getCalendarDateForDay(state.planStartDate, d);
            const isSelected = state.selectedDay === d;
            const bg =
              pct === 100
                ? 'var(--accent-mint)'
                : pct > 0
                ? 'var(--accent-peach)'
                : 'var(--bg-white)';

            return (
              <button
                key={d}
                type="button"
                onClick={() => {
                  onSelectDay(d);
                  onNavigate('DAILY PLAN');
                }}
                style={{
                  textAlign: 'left',
                  padding: 10,
                  backgroundColor: bg,
                  border: isSelected ? '4px solid var(--ink)' : '2px solid var(--ink)',
                  boxShadow: isSelected ? '4px 4px 0 var(--shadow-coral)' : '3px 3px 0 var(--ink)',
                  cursor: 'pointer',
                  color: 'var(--ink)',
                  fontFamily: 'VT323, monospace',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span className="font-pixel" style={{ fontSize: 10 }}>
                    DAY {getDayInMonth(d)}
                  </span>
                  {d % 7 === 0 && (
                    <span className="cat-badge cat-EXAMS" style={{ fontSize: 8 }}>
                      SUN
                    </span>
                  )}
                </div>
                <div style={{ fontSize: 16, color: 'var(--ink-muted)', marginTop: 2 }}>{dateStr}</div>
                <div style={{ fontSize: 20, fontWeight: 'bold', margin: '4px 0' }}>
                  {pct}% ({completed}/{total})
                </div>
                <div className="mini-bar-track" style={{ marginBottom: 4 }}>
                  <div
                    className="mini-bar-fill"
                    style={{
                      width: `${pct}%`,
                      backgroundColor: pct === 100 ? 'var(--accent-mint)' : 'var(--accent-peach)',
                    }}
                  />
                </div>
                <div style={{ fontSize: 16 }}>Focus: {formatMinutes(focus)}</div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Reflections Archive */}
      <section className="brutal-card">
        <h2 className="font-pixel" style={{ fontSize: 13, margin: '0 0 12px' }}>
          SAVED DAILY REFLECTIONS ({savedReflections.length})
        </h2>
        {savedReflections.length === 0 ? (
          <div style={{ fontSize: 19 }}>
            No reflections saved yet. Fill out the Daily Reflection at the bottom of any Daily Mission Log!
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {savedReflections.map((r) => (
              <div key={r.day} className="brutal-panel" style={{ padding: 12 }}>
                <div className="font-pixel" style={{ fontSize: 10, marginBottom: 6 }}>
                  DAY {r.day} ({getCalendarDateForDay(state.planStartDate, r.day)})
                </div>
                {r.accomplished && (
                  <div>
                    <strong>Accomplished:</strong> {r.accomplished}
                  </div>
                )}
                {r.struggled && (
                  <div>
                    <strong>Struggled:</strong> {r.struggled}
                  </div>
                )}
                {r.improve && (
                  <div>
                    <strong>Improve tomorrow:</strong> {r.improve}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* PDF Reference: Skills Check & GitHub Portfolio */}
      <section className="grid-2">
        <div className="brutal-card-mint">
          <h2 className="font-pixel" style={{ fontSize: 12, margin: '0 0 10px' }}>
            DAY 30 SKILLS CHECK (WITHOUT NOTES)
          </h2>
          <ul style={{ margin: 0, paddingLeft: 20 }}>
            {SKILLS_CHECK_DAY_30.map((item) => (
              <li key={item} style={{ marginBottom: 6 }}>
                {item}
              </li>
            ))}
          </ul>
        </div>
        <div className="brutal-card">
          <h2 className="font-pixel" style={{ fontSize: 12, margin: '0 0 10px' }}>
            GITHUB PORTFOLIO TARGETS (PDF PAGE 10)
          </h2>
          <ul style={{ margin: 0, paddingLeft: 20 }}>
            {GITHUB_PORTFOLIO_CHECKLIST.map((item) => (
              <li key={item} style={{ marginBottom: 6 }}>
                {item}
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
};
