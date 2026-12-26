import React, { useState } from 'react';
import { DistractionCategory, DistractionEntry } from '../types';
import { formatMinutes } from '../utils/storage';
import { PixelAlertIcon, PixelEditIcon, PixelPlusIcon, PixelTrashIcon } from './PixelIcons';

const DISTRACTION_CATEGORIES: DistractionCategory[] = [
  'Social Media',
  'Phone',
  'Unplanned Browsing',
  'Procrastination',
  'Noise',
  'Personal Work',
  'Other',
];

interface DistractionLogProps {
  day: number;
  entries: DistractionEntry[];
  onAdd: (entry: Omit<DistractionEntry, 'id' | 'createdAt'>) => void;
  onUpdate: (id: string, patch: Partial<DistractionEntry>) => void;
  onDelete: (id: string) => void;
}

export const DistractionLog: React.FC<DistractionLogProps> = ({
  day,
  entries,
  onAdd,
  onUpdate,
  onDelete,
}) => {
  const dayEntries = entries.filter((e) => e.day === day);

  const [name, setName] = useState('');
  const [category, setCategory] = useState<DistractionCategory>('Phone');
  const [timeEncountered, setTimeEncountered] = useState(() => {
    const d = new Date();
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  });
  const [durationMinutes, setDurationMinutes] = useState(15);
  const [description, setDescription] = useState('');

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<Partial<DistractionEntry>>({});

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onAdd({
      day,
      name: name.trim(),
      category,
      timeEncountered,
      durationMinutes: Math.max(1, Number(durationMinutes) || 1),
      description: description.trim(),
    });
    setName('');
    setDescription('');
    setDurationMinutes(15);
  };

  // Analytics for today
  const totalCount = dayEntries.length;
  const totalLost = dayEntries.reduce((s, e) => s + e.durationMinutes, 0);

  const freqByCategory: Record<string, number> = {};
  for (const e of dayEntries) {
    freqByCategory[e.category] = (freqByCategory[e.category] || 0) + 1;
  }
  const sortedCategories = Object.entries(freqByCategory).sort((a, b) => b[1] - a[1]);
  const mostCommon = sortedCategories.length > 0 ? sortedCategories[0][0] : 'None yet';

  return (
    <section id="distraction-log" className="brutal-card" style={{ marginTop: 24 }}>
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          justifyContent: 'space-between',
          alignItems: 'center',
          gap: 12,
          marginBottom: 14,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <PixelAlertIcon size={24} />
          <h2 className="font-pixel heading-flicker" style={{ fontSize: 15, margin: 0 }}>
            DISTRACTION LOG (DAY {day})
          </h2>
        </div>
        <div
          className="font-pixel"
          style={{
            fontSize: 10,
            background: 'var(--accent-mint)',
            border: '2px solid var(--ink)',
            padding: '6px 10px',
            boxShadow: '3px 3px 0 var(--ink)',
          }}
        >
          IDENTIFY THE DISTRACTION. REGAIN THE FOCUS.
        </div>
      </div>

      {/* Distraction Analytics Summary */}
      <div className="grid-4" style={{ marginBottom: 18 }}>
        <div className="brutal-panel" style={{ padding: 12 }}>
          <div className="font-pixel" style={{ fontSize: 9, marginBottom: 6 }}>
            TOTAL DISTRACTIONS
          </div>
          <div className="font-pixel" style={{ fontSize: 18 }}>
            {totalCount}
          </div>
        </div>
        <div className="brutal-panel" style={{ padding: 12, background: 'var(--shadow-coral)' }}>
          <div className="font-pixel" style={{ fontSize: 9, marginBottom: 6 }}>
            TOTAL TIME LOST
          </div>
          <div className="font-pixel" style={{ fontSize: 18 }}>
            {formatMinutes(totalLost)}
          </div>
        </div>
        <div className="brutal-panel" style={{ padding: 12, background: 'var(--accent-peach)' }}>
          <div className="font-pixel" style={{ fontSize: 9, marginBottom: 6 }}>
            MOST COMMON
          </div>
          <div style={{ fontSize: 21, fontWeight: 'bold' }}>{mostCommon}</div>
        </div>
        <div className="brutal-panel" style={{ padding: 12 }}>
          <div className="font-pixel" style={{ fontSize: 9, marginBottom: 6 }}>
            BY CATEGORY
          </div>
          {sortedCategories.length === 0 ? (
            <div style={{ fontSize: 17 }}>No entries today</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              {sortedCategories.slice(0, 3).map(([cat, count]) => (
                <div key={cat} style={{ fontSize: 16 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                    <span>{cat}</span>
                    <strong>{count}</strong>
                  </div>
                  <div className="mini-bar-track" style={{ height: 8 }}>
                    <div
                      className="mini-bar-fill"
                      style={{
                        width: `${Math.round((count / totalCount) * 100)}%`,
                        backgroundColor: 'var(--shadow-coral)',
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Add Distraction Form */}
      <form
        onSubmit={handleSubmit}
        className="brutal-panel"
        style={{ padding: 14, marginBottom: 18, background: 'var(--bg-lavender)' }}
      >
        <div className="grid-4" style={{ gap: 12, marginBottom: 12 }}>
          <div>
            <label className="font-pixel" style={{ fontSize: 9, display: 'block', marginBottom: 4 }}>
              DISTRACTION NAME *
            </label>
            <input
              type="text"
              className="brutal-input"
              placeholder="e.g. YouTube Shorts"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>

          <div>
            <label className="font-pixel" style={{ fontSize: 9, display: 'block', marginBottom: 4 }}>
              CATEGORY
            </label>
            <select
              className="brutal-select"
              value={category}
              onChange={(e) => setCategory(e.target.value as DistractionCategory)}
            >
              {DISTRACTION_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="font-pixel" style={{ fontSize: 9, display: 'block', marginBottom: 4 }}>
              TIME ENCOUNTERED
            </label>
            <input
              type="time"
              className="brutal-input"
              value={timeEncountered}
              onChange={(e) => setTimeEncountered(e.target.value)}
            />
          </div>

          <div>
            <label className="font-pixel" style={{ fontSize: 9, display: 'block', marginBottom: 4 }}>
              DURATION WASTED (MIN)
            </label>
            <input
              type="number"
              min={1}
              max={600}
              className="brutal-input"
              value={durationMinutes}
              onChange={(e) => setDurationMinutes(Number(e.target.value))}
            />
          </div>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'flex-end' }}>
          <div style={{ flex: 1, minWidth: 220 }}>
            <label className="font-pixel" style={{ fontSize: 9, display: 'block', marginBottom: 4 }}>
              DESCRIPTION (OPTIONAL)
            </label>
            <input
              type="text"
              className="brutal-input"
              placeholder="What triggered it? How can we prevent it next block?"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>
          <button type="submit" className="brutal-btn brutal-btn-coral">
            <PixelPlusIcon size={16} />
            ADD DISTRACTION
          </button>
        </div>
      </form>

      {/* Recorded Distractions Table */}
      <div className="brutal-table-wrap">
        <table className="brutal-table">
          <thead>
            <tr>
              <th>Time</th>
              <th>Distraction</th>
              <th>Category</th>
              <th>Lost (min)</th>
              <th>Description</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {dayEntries.length === 0 ? (
              <tr>
                <td colSpan={6} style={{ textAlign: 'center', padding: 18 }}>
                  No distractions logged for Day {day}. Keep your focus steady!
                </td>
              </tr>
            ) : (
              dayEntries.map((entry) => {
                const isEditing = editingId === entry.id;
                return (
                  <tr key={entry.id}>
                    <td style={{ whiteSpace: 'nowrap' }}>
                      {isEditing ? (
                        <input
                          type="time"
                          className="brutal-input"
                          value={editDraft.timeEncountered ?? entry.timeEncountered}
                          onChange={(e) =>
                            setEditDraft((d) => ({ ...d, timeEncountered: e.target.value }))
                          }
                        />
                      ) : (
                        entry.timeEncountered
                      )}
                    </td>
                    <td>
                      {isEditing ? (
                        <input
                          type="text"
                          className="brutal-input"
                          value={editDraft.name ?? entry.name}
                          onChange={(e) => setEditDraft((d) => ({ ...d, name: e.target.value }))}
                        />
                      ) : (
                        <strong>{entry.name}</strong>
                      )}
                    </td>
                    <td>
                      {isEditing ? (
                        <select
                          className="brutal-select"
                          value={editDraft.category ?? entry.category}
                          onChange={(e) =>
                            setEditDraft((d) => ({
                              ...d,
                              category: e.target.value as DistractionCategory,
                            }))
                          }
                        >
                          {DISTRACTION_CATEGORIES.map((c) => (
                            <option key={c} value={c}>
                              {c}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <span className="cat-badge cat-CYBERSECURITY">{entry.category}</span>
                      )}
                    </td>
                    <td>
                      {isEditing ? (
                        <input
                          type="number"
                          min={1}
                          className="brutal-input"
                          style={{ width: 80 }}
                          value={editDraft.durationMinutes ?? entry.durationMinutes}
                          onChange={(e) =>
                            setEditDraft((d) => ({
                              ...d,
                              durationMinutes: Math.max(1, Number(e.target.value) || 1),
                            }))
                          }
                        />
                      ) : (
                        `${entry.durationMinutes}m`
                      )}
                    </td>
                    <td>
                      {isEditing ? (
                        <input
                          type="text"
                          className="brutal-input"
                          value={editDraft.description ?? entry.description}
                          onChange={(e) =>
                            setEditDraft((d) => ({ ...d, description: e.target.value }))
                          }
                        />
                      ) : (
                        entry.description || '-'
                      )}
                    </td>
                    <td style={{ whiteSpace: 'nowrap' }}>
                      <div style={{ display: 'flex', gap: 6 }}>
                        {isEditing ? (
                          <button
                            type="button"
                            className="brutal-btn brutal-btn-mint"
                            style={{ padding: '4px 8px', fontSize: 17 }}
                            onClick={() => {
                              onUpdate(entry.id, editDraft);
                              setEditingId(null);
                              setEditDraft({});
                            }}
                          >
                            SAVE
                          </button>
                        ) : (
                          <button
                            type="button"
                            className="brutal-btn brutal-btn-ghost"
                            style={{ padding: '4px 8px' }}
                            title="Edit distraction"
                            onClick={() => {
                              setEditingId(entry.id);
                              setEditDraft(entry);
                            }}
                          >
                            <PixelEditIcon size={16} />
                          </button>
                        )}
                        <button
                          type="button"
                          className="brutal-btn brutal-btn-coral"
                          style={{ padding: '4px 8px' }}
                          title="Delete distraction"
                          onClick={() => onDelete(entry.id)}
                        >
                          <PixelTrashIcon size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
};
