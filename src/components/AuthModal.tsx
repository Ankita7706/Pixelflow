import React, { useState } from 'react';
import { User } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

interface AuthModalProps {
  open: boolean;
  user: User | null;
  syncing: boolean;
  onClose: () => void;
  onPushLocalToCloud: () => Promise<void>;
  onPullCloudToLocal: () => Promise<void>;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  open,
  user,
  syncing,
  onClose,
  onPushLocalToCloud,
  onPullCloudToLocal,
}) => {
  const [mode, setMode] = useState<'SIGNIN' | 'SIGNUP'>('SIGNIN');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  if (!open) return null;

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase) return;
    setLoading(true);
    setErrorMsg(null);
    setInfoMsg(null);
    try {
      if (mode === 'SIGNIN') {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        setInfoMsg('Signed in! Syncing with Supabase...');
        setTimeout(() => {
          onClose();
        }, 700);
      } else {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            emailRedirectTo: window.location.origin,
          },
        });
        if (error) throw error;
        setInfoMsg(
          `Account created! Check your email for the confirmation link (redirects to ${window.location.origin}).`
        );
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleSignOut = async () => {
    if (!supabase) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      await supabase.auth.signOut();
      setInfoMsg('Signed out. Local IndexedDB data remains intact.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Sign out failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Supabase Cloud Sync"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 500,
        backgroundColor: 'rgba(52, 37, 61, 0.55)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
      }}
      onClick={onClose}
    >
      <div
        className="brutal-card"
        style={{ width: '100%', maxWidth: 480 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 14,
          }}
        >
          <h2 className="font-pixel" style={{ fontSize: 13, margin: 0 }}>
            SUPABASE CLOUD SYNC
          </h2>
          <button
            type="button"
            className="brutal-btn brutal-btn-coral"
            style={{ padding: '4px 10px' }}
            onClick={onClose}
          >
            X
          </button>
        </div>

        {!isSupabaseConfigured ? (
          <div className="brutal-panel" style={{ padding: 12, background: 'var(--accent-peach)' }}>
            <div className="font-pixel" style={{ fontSize: 10, marginBottom: 8 }}>
              ENV VARS NOT CONFIGURED
            </div>
            <div style={{ fontSize: 18 }}>
              Add <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code> to{' '}
              <code>.env.local</code> (and Netlify Environment Variables), then run{' '}
              <code>supabase/schema.sql</code> in Supabase SQL Editor.
            </div>
          </div>
        ) : user ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div className="brutal-panel" style={{ padding: 12, background: 'var(--accent-mint)' }}>
              <div className="font-pixel" style={{ fontSize: 9, marginBottom: 4 }}>
                AUTHENTICATED USER
              </div>
              <div style={{ fontSize: 21, fontWeight: 'bold' }}>{user.email}</div>
              <div style={{ fontSize: 16 }}>
                Status: {syncing ? 'SYNCING...' : 'CONNECTED & AUTO-SAVING'}
              </div>
            </div>

            <button
              type="button"
              className="brutal-btn brutal-btn-peach"
              disabled={syncing || loading}
              onClick={async () => {
                setErrorMsg(null);
                try {
                  await onPushLocalToCloud();
                  setInfoMsg('Local IndexedDB progress merged to Supabase.');
                } catch (err) {
                  setErrorMsg(err instanceof Error ? err.message : 'Migration failed.');
                }
              }}
            >
              MIGRATE / PUSH LOCAL INDEXEDDB TO CLOUD
            </button>

            <button
              type="button"
              className="brutal-btn brutal-btn-ghost"
              disabled={syncing || loading}
              onClick={async () => {
                setErrorMsg(null);
                try {
                  await onPullCloudToLocal();
                  setInfoMsg('Latest Supabase data loaded.');
                } catch (err) {
                  setErrorMsg(err instanceof Error ? err.message : 'Sync failed.');
                }
              }}
            >
              PULL LATEST FROM CLOUD
            </button>

            <button
              type="button"
              className="brutal-btn brutal-btn-coral"
              disabled={loading}
              onClick={handleSignOut}
            >
              SIGN OUT
            </button>
          </div>
        ) : (
          <form onSubmit={handleAuth} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'flex', gap: 8 }}>
              <button
                type="button"
                className={`brutal-btn ${mode === 'SIGNIN' ? 'brutal-btn-active' : 'brutal-btn-ghost'}`}
                style={{ flex: 1 }}
                onClick={() => setMode('SIGNIN')}
              >
                SIGN IN
              </button>
              <button
                type="button"
                className={`brutal-btn ${mode === 'SIGNUP' ? 'brutal-btn-active' : 'brutal-btn-ghost'}`}
                style={{ flex: 1 }}
                onClick={() => setMode('SIGNUP')}
              >
                SIGN UP
              </button>
            </div>

            <div>
              <label className="font-pixel" style={{ fontSize: 9, display: 'block', marginBottom: 4 }}>
                EMAIL
              </label>
              <input
                type="email"
                className="brutal-input"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>

            <div>
              <label className="font-pixel" style={{ fontSize: 9, display: 'block', marginBottom: 4 }}>
                PASSWORD
              </label>
              <input
                type="password"
                className="brutal-input"
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>

            <button
              type="submit"
              className="brutal-btn brutal-btn-mint"
              disabled={loading}
            >
              {loading ? 'CONNECTING...' : mode === 'SIGNIN' ? 'SIGN IN & SYNC' : 'CREATE ACCOUNT'}
            </button>
            {mode === 'SIGNIN' && email && (
              <button
                type="button"
                className="brutal-btn brutal-btn-ghost"
                disabled={loading}
                onClick={async () => {
                  if (!supabase) return;
                  setLoading(true);
                  setErrorMsg(null);
                  setInfoMsg(null);
                  try {
                    const { error } = await supabase.auth.resend({
                      type: 'signup',
                      email,
                      options: { emailRedirectTo: window.location.origin },
                    });
                    if (error) throw error;
                    setInfoMsg(`Confirmation email resent to ${email}.`);
                  } catch (err) {
                    setErrorMsg(err instanceof Error ? err.message : 'Failed to resend email.');
                  } finally {
                    setLoading(false);
                  }
                }}
              >
                RESEND CONFIRMATION EMAIL
              </button>
            )}
          </form>
        )}

        {errorMsg && (
          <div
            className="brutal-panel"
            style={{ marginTop: 12, padding: 8, background: 'var(--shadow-coral)' }}
          >
            {errorMsg}
          </div>
        )}
        {infoMsg && (
          <div
            className="brutal-panel"
            style={{ marginTop: 12, padding: 8, background: 'var(--accent-mint)' }}
          >
            {infoMsg}
          </div>
        )}
      </div>
    </div>
  );
};
