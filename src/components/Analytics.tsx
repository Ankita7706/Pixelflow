import React, { useState } from 'react';
import {
  ArcElement,
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Legend,
  LinearScale,
  LineElement,
  PointElement,
  Tooltip,
} from 'chart.js';
import { Bar, Doughnut, Line } from 'react-chartjs-2';
import { AppState } from '../types';
import {
  formatMinutes,
  getAllCategories,
  getCalendarDateForDay,
  getDayCompletion,
  getFocusMinutesForDay,
} from '../utils/storage';
import { PixelCheckBoxIcon } from './PixelIcons';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Tooltip,
  Legend
);

interface AnalyticsProps {
  state: AppState;
  onToggleMilestone: (id: string) => void;
}

export const Analytics: React.FC<AnalyticsProps> = ({ state, onToggleMilestone }) => {
  const [range, setRange] = useState<'7' | '30'>('7');
  const categories = getAllCategories(state);

  const currentDay = state.selectedDay || 1;
  const daysToShow: number[] =
    range === '30'
      ? Array.from({ length: 30 }, (_, i) => i + 1)
      : (() => {
          const end = Math.max(7, currentDay);
          const start = Math.max(1, end - 6);
          return Array.from({ length: end - start + 1 }, (_, i) => start + i);
        })();

  const labels = daysToShow.map(
    (d) => `D${d} (${getCalendarDateForDay(state.planStartDate, d).slice(5)})`
  );

  // A. Daily Productivity Line Chart
  const completionSeries = daysToShow.map((d) => getDayCompletion(state.tasksByDay[d] || []).pct);

  const lineData = {
    labels,
    datasets: [
      {
        label: 'Completion %',
        data: completionSeries,
        borderColor: '#4a3b52',
        backgroundColor: '#a8e6cf',
        borderWidth: 3,
        pointRadius: 5,
        pointBackgroundColor: '#ffd89b',
        pointBorderColor: '#4a3b52',
        pointBorderWidth: 2,
        tension: 0,
      },
    ],
  };

  // B. Category-wise Completed Tasks Doughnut
  const maxDay = Math.max(30, (state.currentMonth || 1) * 30);
  const categoryCounts = categories.map((cat) => {
    let count = 0;
    for (let d = 1; d <= maxDay; d++) {
      for (const t of state.tasksByDay[d] || []) {
        if (t.category === cat && t.completed) count++;
      }
    }
    return count;
  });
  const totalCompletedAll = categoryCounts.reduce((a, b) => a + b, 0);

  const paletteColors = ['#ffcc70', '#ff9c7d', '#7de2b8', '#dfc2ee', '#b5d8ff', '#f7b2e6'];
  const displayCats = categories.length > 0 ? categories : ['NO CATEGORIES'];
  const categoryPieData = {
    labels: displayCats,
    datasets: [
      {
        data:
          categories.length === 0 || totalCompletedAll === 0
            ? displayCats.map(() => 1)
            : categoryCounts,
        backgroundColor: displayCats.map((_, i) => paletteColors[i % paletteColors.length]),
        borderColor: '#4a3b52',
        borderWidth: 3,
      },
    ],
  };

  // C. Focus Time Bar Chart
  const focusSeries = daysToShow.map((d) => getFocusMinutesForDay(state, d));
  const focusBarData = {
    labels,
    datasets: [
      {
        label: 'Focus Minutes',
        data: focusSeries,
        backgroundColor: '#ffd89b',
        borderColor: '#4a3b52',
        borderWidth: 2,
      },
    ],
  };

  // D. Distraction Category Frequency
  const distByCat: Record<string, number> = {};
  for (const d of state.distractions) {
    distByCat[d.category] = (distByCat[d.category] || 0) + 1;
  }
  const distLabels = Object.keys(distByCat);
  const distValues = Object.values(distByCat);
  const distChartData = {
    labels: distLabels.length > 0 ? distLabels : ['No Distractions'],
    datasets: [
      {
        label: 'Occurrences',
        data: distValues.length > 0 ? distValues : [0],
        backgroundColor: '#ffb8a1',
        borderColor: '#4a3b52',
        borderWidth: 2,
      },
    ],
  };

  const commonOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        labels: {
          color: '#4a3b52',
          font: { family: "'VT323', monospace", size: 17 },
        },
      },
    },
    scales: {
      x: {
        ticks: { color: '#4a3b52', font: { family: "'VT323', monospace", size: 15 } },
        grid: { color: 'rgba(74, 59, 82, 0.15)' },
      },
      y: {
        ticks: { color: '#4a3b52', font: { family: "'VT323', monospace", size: 15 } },
        grid: { color: 'rgba(74, 59, 82, 0.15)' },
        beginAtZero: true,
      },
    },
  };

  // E. Weekly Report Summaries
  const weeks = [
    { label: 'WEEK 1 (DAYS 1-7)', start: 1, end: 7 },
    { label: 'WEEK 2 (DAYS 8-14)', start: 8, end: 14 },
    { label: 'WEEK 3 (DAYS 15-21)', start: 15, end: 21 },
    { label: 'WEEK 4 (DAYS 22-30)', start: 22, end: 30 },
  ].map((w) => {
    let tasksDone = 0;
    let tasksTotal = 0;
    let focusMins = 0;
    let distMins = 0;
    for (let d = w.start; d <= w.end; d++) {
      const c = getDayCompletion(state.tasksByDay[d] || []);
      tasksDone += c.completed;
      tasksTotal += c.total;
      focusMins += getFocusMinutesForDay(state, d);
      distMins += state.distractions
        .filter((x) => x.day === d)
        .reduce((s, x) => s + x.durationMinutes, 0);
    }
    const avgPct = tasksTotal > 0 ? Math.round((tasksDone / tasksTotal) * 100) : 0;
    return { ...w, tasksDone, tasksTotal, avgPct, focusMins, distMins };
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
      {/* Header & Range Switcher */}
      <section
        className="brutal-card-peach"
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
            ANALYTICS &amp; PRODUCTIVITY REPORTS
          </h1>
          <div style={{ fontSize: 20 }}>
            Live metrics computed from your Daily Mission Log, Pomodoro sessions, and Distraction Log.
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button
            type="button"
            className={`brutal-btn ${range === '7' ? 'brutal-btn-active' : 'brutal-btn-ghost'}`}
            onClick={() => setRange('7')}
          >
            LAST 7 DAYS
          </button>
          <button
            type="button"
            className={`brutal-btn ${range === '30' ? 'brutal-btn-active' : 'brutal-btn-ghost'}`}
            onClick={() => setRange('30')}
          >
            30-DAY VIEW
          </button>
        </div>
      </section>

      {/* Charts Grid */}
      <section className="grid-2">
        {/* A. Daily Productivity Line Chart */}
        <div className="brutal-card">
          <h2 className="font-pixel" style={{ fontSize: 12, margin: '0 0 12px' }}>
            A. DAILY PRODUCTIVITY (%)
          </h2>
          <div style={{ height: 260 }}>
            <Line
              data={lineData}
              options={{
                ...commonOptions,
                scales: {
                  ...commonOptions.scales,
                  y: { ...commonOptions.scales.y, max: 100 },
                },
              }}
            />
          </div>
        </div>

        {/* B. Category-wise Productivity Doughnut */}
        <div className="brutal-card">
          <h2 className="font-pixel" style={{ fontSize: 12, margin: '0 0 12px' }}>
            B. COMPLETED TASKS BY CATEGORY ({totalCompletedAll} TOTAL)
          </h2>
          <div style={{ height: 260 }}>
            <Doughnut
              data={categoryPieData}
              options={{
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                  legend: {
                    position: 'right',
                    labels: {
                      color: '#4a3b52',
                      font: { family: "'VT323', monospace", size: 18 },
                    },
                  },
                },
              }}
            />
          </div>
          {totalCompletedAll === 0 && (
            <div style={{ fontSize: 16, color: 'var(--ink-muted)', marginTop: 6 }}>
              Placeholder equal segments shown until your first task is completed.
            </div>
          )}
        </div>

        {/* C. Focus Time Bar Graph */}
        <div className="brutal-card">
          <h2 className="font-pixel" style={{ fontSize: 12, margin: '0 0 12px' }}>
            C. FOCUS TIME PER DAY (MINUTES)
          </h2>
          <div style={{ height: 260 }}>
            <Bar data={focusBarData} options={commonOptions} />
          </div>
        </div>

        {/* D. Distraction Categories */}
        <div className="brutal-card">
          <h2 className="font-pixel" style={{ fontSize: 12, margin: '0 0 12px' }}>
            D. DISTRACTION FREQUENCY BY CATEGORY
          </h2>
          <div style={{ height: 260 }}>
            <Bar data={distChartData} options={commonOptions} />
          </div>
        </div>
      </section>

      {/* E. Weekly Report */}
      <section className="brutal-card">
        <h2 className="font-pixel" style={{ fontSize: 14, margin: '0 0 14px' }}>
          E. WEEKLY REPORT &amp; PDF MILESTONES
        </h2>
        <div className="grid-4" style={{ marginBottom: 20 }}>
          {weeks.map((w) => (
            <div key={w.label} className="brutal-panel" style={{ padding: 12 }}>
              <div className="font-pixel" style={{ fontSize: 9, marginBottom: 8 }}>
                {w.label}
              </div>
              <div style={{ fontSize: 20 }}>
                Completion: <strong>{w.avgPct}%</strong> ({w.tasksDone}/{w.tasksTotal})
              </div>
              <div style={{ fontSize: 19 }}>
                Focus Time: <strong>{formatMinutes(w.focusMins)}</strong>
              </div>
              <div style={{ fontSize: 19 }}>
                Distractions: <strong>{formatMinutes(w.distMins)}</strong>
              </div>
            </div>
          ))}
        </div>

        <div className="font-pixel" style={{ fontSize: 11, marginBottom: 10 }}>
          SUNDAY MILESTONES CHECKLIST (FROM PDF SECTION 7)
        </div>
        <div className="grid-2">
          {state.milestones.map((m) => (
            <div
              key={m.id}
              onClick={() => onToggleMilestone(m.id)}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 10,
                padding: '8px 10px',
                border: '2px solid var(--ink)',
                background: m.completed ? 'var(--accent-mint)' : 'var(--bg-white)',
                boxShadow: '3px 3px 0 var(--ink)',
                cursor: 'pointer',
              }}
            >
              <PixelCheckBoxIcon size={20} checked={m.completed} />
              <span className={`cat-badge cat-${m.category}`}>DAY {m.byDay}</span>
              <span style={{ textDecoration: m.completed ? 'line-through' : 'none' }}>
                {m.text}
              </span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
