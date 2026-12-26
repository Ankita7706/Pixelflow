import React, { useState } from 'react';
import { User } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

interface AccountPageProps {
  user: User | null;
  syncing: boolean;
  onPushLocalToCloud: () => Promise<void>;
  onPullCloudToLocal: () => Promise<void>;
  onContinueToDashboard: () => void;
}

export const AccountPage: React.FC<AccountPageProps> = ({
  user,
  syncing,
  onPushLocalToCloud,
  onPullCloudToLocal,
  onContinueToDashboard,
}) => {
  const [mode, setMode] = useState<'SIGNIN' | 'SIGNUP'>('SIGNIN');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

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
          onContinueToDashboard();
        }, 600);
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
      const msg = err instanceof Error ? err.message : 'Authentication failed.';
      if (msg.toLowerCase().includes('rate limit')) {
        setErrorMsg(
          'Email rate limit exceeded (Supabase free tier sends ~2-4 emails/hour). Wait a few minutes, or turn OFF "Confirm email" in Supabase Dashboard -> Authentication -> Providers -> Email for instant sign-up.'
        );
      } else {
        setErrorMsg(msg);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleSignOut = async () => {
    if (!supabase) return;
    setLoading(true);
    setErrorMsg(null);
    setInfoMsg(null);
    try {
      await supabase.auth.signOut();
      setInfoMsg('Signed out. Local IndexedDB data remains safe.');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Sign out failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ maxWidth: 560, margin: '24px auto', display: 'flex', flexDirection: 'column', gap: 20 }}>
      <section className="brutal-card-peach">
        <h1 className="font-pixel heading-flicker" style={{ fontSize: 16, margin: '0 0 6px' }}>
          {user ? 'ACCOUNT & CLOUD SYNC' : 'SIGN IN / SIGN UP'}
        </h1>
        <div style={{ fontSize: 20 }}>
          {user
            ? 'Manage your Supabase session and cloud backup.'
            : 'Sign in to sync your 30-day planner across devices.'}
        </div>
      </section>

      <section className="brutal-card">
        {!isSupabaseConfigured ? (
          <div className="brutal-panel" style={{ padding: 14, background: 'var(--accent-peach)' }}>
            <div className="font-pixel" style={{ fontSize: 10, marginBottom: 8 }}>
              ENV VARS NOT CONFIGURED
            </div>
            <div style={{ fontSize: 18 }}>
              Add <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code> to{' '}
              <code>.env.local</code> and Netlify Environment Variables.
            </div>
          </div>
        ) : user ? (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div className="brutal-panel" style={{ padding: 14, background: 'var(--accent-mint)' }}>
              <div className="font-pixel" style={{ fontSize: 9, marginBottom: 6 }}>
                SIGNED IN AS
              </div>
              <div style={{ fontSize: 24, fontWeight: 'bold' }}>{user.email}</div>
              <div style={{ fontSize: 17, marginTop: 4 }}>
                STATUS: <strong>{syncing ? 'SYNCING...' : 'CONNECTED & AUTO-SAVING'}</strong>
              </div>
            </div>

            <button
              type="button"
              className="brutal-btn brutal-btn-mint"
              onClick={onContinueToDashboard}
            >
              GO TO DASHBOARD &rarr;
            </button>

            <button
              type="button"
              className="brutal-btn brutal-btn-peach"
              disabled={syncing || loading}
              onClick={async () => {
                setErrorMsg(null);
                setInfoMsg(null);
                try {
                  await onPushLocalToCloud();
                  setInfoMsg('Local IndexedDB progress pushed to Supabase.');
                } catch (err) {
                  setErrorMsg(err instanceof Error ? err.message : 'Sync failed.');
                }
              }}
            >
              PUSH LOCAL INDEXEDDB TO CLOUD
            </button>

            <button
              type="button"
              className="brutal-btn brutal-btn-ghost"
              disabled={syncing || loading}
              onClick={async () => {
                setErrorMsg(null);
                setInfoMsg(null);
                try {
                  await onPullCloudToLocal();
                  setInfoMsg('Latest Supabase data loaded.');
                } catch (err) {
                  setErrorMsg(err instanceof Error ? err.message : 'Pull failed.');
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
          <form onSubmit={handleAuth} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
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
                placeholder="you@example.com"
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
                placeholder="Min 6 characters"
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>

            <button type="submit" className="brutal-btn brutal-btn-mint" disabled={loading}>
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

            <button
              type="button"
              className="brutal-btn brutal-btn-ghost"
              onClick={onContinueToDashboard}
            >
              CONTINUE WITHOUT SIGN IN (LOCAL MODE)
            </button>
          </form>
        )}

        {errorMsg && (
          <div
            className="brutal-panel"
            style={{ marginTop: 14, padding: 10, background: 'var(--shadow-coral)' }}
          >
            {errorMsg}
          </div>
        )}
        {infoMsg && (
          <div
            className="brutal-panel"
            style={{ marginTop: 14, padding: 10, background: 'var(--accent-mint)' }}
          >
            {infoMsg}
          </div>
        )}
      </section>
    </div>
  );
};
