import React, { useEffect, useState } from 'react';
import { NavTab } from '../types';
import { PixelComputerIcon } from './PixelIcons';

interface NavbarProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  systemStatus: 'PRODUCTIVE' | 'FOCUSING' | 'ON BREAK';
  timerText?: string | null;
  userEmail?: string | null;
  isOffline: boolean;
  syncing: boolean;
  onOpenAuth: () => void;
}

const NAV_ITEMS: NavTab[] = ['DASHBOARD', 'DAILY PLAN', 'ANALYTICS', 'POMODORO', 'HISTORY'];

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  onSelectTab,
  systemStatus,
  timerText,
  userEmail,
  isOffline,
  syncing,
  onOpenAuth,
}) => {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const dateStr = now.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  const timeStr = now.toLocaleTimeString('en-US', {
    hour12: false,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });

  const statusColor =
    systemStatus === 'FOCUSING'
      ? 'var(--accent-peach)'
      : systemStatus === 'ON BREAK'
      ? 'var(--shadow-coral)'
      : 'var(--accent-mint)';

  return (
    <header
      style={{
        position: 'sticky',
        top: 0,
        zIndex: 100,
        backgroundColor: 'var(--bg-card)',
        borderBottom: '4px solid var(--ink)',
        boxShadow: '0 4px 0 var(--shadow-coral)',
      }}
    >
      <div
        style={{
          maxWidth: 1320,
          margin: '0 auto',
          padding: '10px 16px',
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
        }}
      >
        {/* Logo */}
        <button
          type="button"
          onClick={() => onSelectTab('DASHBOARD')}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            background: 'var(--accent-peach)',
            border: '2px solid var(--ink)',
            boxShadow: '3px 3px 0 var(--ink)',
            padding: '6px 12px',
            cursor: 'pointer',
            color: 'var(--ink)',
          }}
        >
          <PixelComputerIcon size={24} />
          <span className="font-pixel heading-flicker" style={{ fontSize: 13 }}>
            PIXELFLOW
          </span>
        </button>

        {/* Navigation */}
        <nav
          aria-label="Main navigation"
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: 8,
            alignItems: 'center',
          }}
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item;
            return (
              <button
                key={item}
                type="button"
                onClick={() => onSelectTab(item)}
                className={`brutal-btn ${isActive ? 'brutal-btn-active' : 'brutal-btn-ghost'}`}
                style={{ padding: '7px 11px', fontSize: 19 }}
              >
                [ {item} ]
              </button>
            );
          })}
        </nav>

        {/* Clock & Status */}
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            gap: 10,
          }}
        >
          <div
            className="brutal-panel"
            style={{
              padding: '4px 10px',
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              fontSize: 18,
            }}
          >
            <span>{dateStr}</span>
            <span style={{ fontWeight: 'bold' }}>{timeStr}</span>
          </div>
          <div
            style={{
              backgroundColor: statusColor,
              border: '2px solid var(--ink)',
              boxShadow: '3px 3px 0 var(--ink)',
              padding: '6px 9px',
              fontSize: 9,
            }}
            className="font-pixel"
          >
            SYSTEM STATUS: {systemStatus}
            {timerText ? ` (${timerText})` : ''}
          </div>
          <button
            type="button"
            onClick={onOpenAuth}
            className={`brutal-btn ${
              activeTab === 'ACCOUNT'
                ? 'brutal-btn-active'
                : isOffline
                ? 'brutal-btn-coral'
                : userEmail
                ? 'brutal-btn-mint'
                : 'brutal-btn-ghost'
            }`}
            style={{ padding: '6px 10px', fontSize: 17 }}
            title={userEmail ? `Signed in as ${userEmail}` : 'Sign In / Sign Up'}
          >
            {isOffline
              ? '[ OFFLINE ]'
              : syncing
              ? '[ SYNCING... ]'
              : userEmail
              ? '[ ACCOUNT / SIGN OUT ]'
              : '[ SIGN IN ]'}
          </button>
        </div>
      </div>
    </header>
  );
};
