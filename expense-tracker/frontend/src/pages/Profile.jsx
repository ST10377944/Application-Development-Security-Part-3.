// pages/Profile.jsx
import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../utils/api';
import { CATEGORIES } from '../utils/format';
import toast from 'react-hot-toast';

const BADGE_INFO = {
  logging_7:       { emoji: '🔥', desc: 'Log expenses 7 days in a row' },
  budget_streak_3: { emoji: '🏆', desc: 'Stay within budget 3 months in a row' },
};

const AVATAR_COLORS = [
  '#6366f1','#7c6af7','#a855f7','#ec4899','#ef4444',
  '#f97316','#eab308','#22d3a0','#22d3ee','#3b82f6',
];

export default function Profile() {
  const { user, refetch } = useAuth();

  const [badges,  setBadges]  = useState([]);
  const [alerts,  setAlerts]  = useState([]);   // ALL saved alerts for management
  const [loading, setLoading] = useState(true);

  // Alert form
  const [alertForm, setAlertForm] = useState({ category: '', threshold_pct: 80 });

  // Password change form
  const [pwForm,    setPwForm]    = useState({ current_password: '', new_password: '', confirm: '' });
  const [pwLoading, setPwLoading] = useState(false);
  const [pwErrors,  setPwErrors]  = useState([]);
  const [showPw,    setShowPw]    = useState(false);

  // Avatar picker
  const [avatarLoading, setAvatarLoading] = useState(false);
  const [selectedColor, setSelectedColor]  = useState(user?.avatar_color || '#6366f1');

  const load = async () => {
    setLoading(true);
    try {
      const [b, a] = await Promise.all([
        api.get('/badges'),
        api.get('/badges/alerts/all'),   // fetch ALL alerts, not just triggered ones
      ]);
      setBadges(b.data.badges);
      setAlerts(a.data.alerts);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);
  useEffect(() => { setSelectedColor(user?.avatar_color || '#6366f1'); }, [user]);

  // ── Alert handlers ──────────────────────────────────────────────────────────
  const addAlert = async (e) => {
    e.preventDefault();
    try {
      await api.post('/badges/alerts', alertForm);
      toast.success('Alert created');
      setAlertForm({ category: '', threshold_pct: 80 });
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const deleteAlert = async (id) => {
    try {
      await api.delete(`/badges/alerts/${id}`);
      toast.success('Alert removed');
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  // ── Password change ──────────────────────────────────────────────────────────
  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setPwErrors([]);
    if (pwForm.new_password !== pwForm.confirm) {
      setPwErrors([{ msg: 'New passwords do not match' }]);
      return;
    }
    setPwLoading(true);
    try {
      await api.put('/auth/password', {
        current_password: pwForm.current_password,
        new_password: pwForm.new_password,
      });
      toast.success('Password changed successfully');
      setPwForm({ current_password: '', new_password: '', confirm: '' });
      setShowPw(false);
    } catch (err) {
      setPwErrors([{ msg: err.message }]);
    } finally {
      setPwLoading(false);
    }
  };

  // ── Avatar color ─────────────────────────────────────────────────────────────
  const saveAvatarColor = async (color) => {
    setSelectedColor(color);
    setAvatarLoading(true);
    try {
      await api.put('/auth/avatar', { avatar_color: color });
      await refetch();   // refresh AuthContext so sidebar updates
      toast.success('Avatar color updated');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setAvatarLoading(false);
    }
  };

  const DEFINED_BADGES = Object.entries(BADGE_INFO);
  const earnedIds = badges.map(b => b.badge_type);

  return (
    <div className="fade-up" style={{ display: 'flex', flexDirection: 'column', gap: 28 }}>
      <h1 style={{ fontSize: '2rem' }}>Profile</h1>

      {/* ── User card ────────────────────────────────────────────────────── */}
      <div className="card">
        <div style={{ display: 'flex', alignItems: 'center', gap: 20, flexWrap: 'wrap' }}>
          {/* Avatar */}
          <div style={{
            width: 72, height: 72, borderRadius: '50%', flexShrink: 0,
            background: selectedColor,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontFamily: 'var(--font-head)', fontWeight: 800, fontSize: '28px', color: '#fff',
            boxShadow: `0 0 0 4px color-mix(in srgb, ${selectedColor} 30%, transparent)`,
            transition: 'all 0.3s',
          }}>
            {user?.username?.[0]?.toUpperCase()}
          </div>
          <div>
            <h2 style={{ fontSize: '1.4rem' }}>{user?.username}</h2>
            <div style={{ fontSize: '14px', color: 'var(--text2)', marginTop: 2 }}>{user?.email}</div>
            <div style={{ marginTop: 8 }}>
              <span style={{
                fontSize: '12px', padding: '2px 10px', borderRadius: 999, fontWeight: 600,
                background: user?.role === 'admin' ? 'rgba(245,166,35,0.15)' : 'rgba(124,106,247,0.15)',
                color: user?.role === 'admin' ? 'var(--amber)' : 'var(--accent2)',
              }}>
                {user?.role}
              </span>
            </div>
          </div>
        </div>

        {/* Avatar color picker */}
        <div style={{ marginTop: 20, paddingTop: 20, borderTop: '1px solid var(--border)' }}>
          <div style={{ fontSize: '12px', color: 'var(--text3)', marginBottom: 10, textTransform: 'uppercase', letterSpacing: '0.06em', fontWeight: 600 }}>
            Avatar Color {avatarLoading && <span style={{ color: 'var(--accent2)' }}>saving…</span>}
          </div>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            {AVATAR_COLORS.map(color => (
              <div
                key={color}
                className={`color-swatch${color === selectedColor ? ' selected' : ''}`}
                style={{ background: color }}
                onClick={() => saveAvatarColor(color)}
                title={color}
              />
            ))}
          </div>
        </div>

        {/* Password change toggle */}
        <div style={{ marginTop: 20, paddingTop: 20, borderTop: '1px solid var(--border)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <div style={{ fontWeight: 600, fontSize: '14px' }}>Password</div>
              <div style={{ fontSize: '13px', color: 'var(--text3)' }}>Change your account password</div>
            </div>
            <button className="btn btn-secondary btn-sm" onClick={() => { setShowPw(s => !s); setPwErrors([]); }}>
              {showPw ? 'Cancel' : 'Change Password'}
            </button>
          </div>

          {showPw && (
            <form onSubmit={handlePasswordChange} style={{ marginTop: 16, display: 'flex', flexDirection: 'column', gap: 14, maxWidth: 400 }}>
              <div className="form-group">
                <label className="form-label">Current Password</label>
                <input className="form-input" type="password" autoComplete="current-password"
                  value={pwForm.current_password}
                  onChange={e => setPwForm(f => ({ ...f, current_password: e.target.value }))} required />
              </div>
              <div className="form-group">
                <label className="form-label">New Password</label>
                <input className="form-input" type="password" autoComplete="new-password"
                  placeholder="Min 8 chars, upper + lower + digit + special"
                  value={pwForm.new_password}
                  onChange={e => setPwForm(f => ({ ...f, new_password: e.target.value }))} required />
              </div>
              <div className="form-group">
                <label className="form-label">Confirm New Password</label>
                <input className="form-input" type="password" autoComplete="new-password"
                  value={pwForm.confirm}
                  onChange={e => setPwForm(f => ({ ...f, confirm: e.target.value }))} required />
              </div>

              {pwErrors.length > 0 && (
                <div style={{ background: 'rgba(255,77,106,0.1)', border: '1px solid rgba(255,77,106,0.3)', borderRadius: 8, padding: 10 }}>
                  {pwErrors.map((e, i) => <div key={i} style={{ fontSize: '13px', color: 'var(--red)' }}>• {e.msg}</div>)}
                </div>
              )}

              <div style={{ display: 'flex', gap: 10 }}>
                <button type="submit" className="btn btn-primary btn-sm" disabled={pwLoading}>
                  {pwLoading ? <span className="spinner" style={{ width: 14, height: 14 }} /> : 'Update Password'}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>

      {/* ── Achievements ─────────────────────────────────────────────────── */}
      <div className="card">
        <h3 style={{ marginBottom: 18 }}>Achievements</h3>
        {loading ? <div className="spinner" /> : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(240px,1fr))', gap: 14 }}>
            {DEFINED_BADGES.map(([type, info]) => {
              const earned = earnedIds.includes(type);
              const badge  = badges.find(b => b.badge_type === type);
              return (
                <div key={type} style={{
                  padding: '18px 20px', borderRadius: 'var(--radius)',
                  border: `1px solid ${earned ? 'rgba(124,106,247,0.4)' : 'var(--border)'}`,
                  background: earned ? 'rgba(124,106,247,0.08)' : 'var(--surface2)',
                  opacity: earned ? 1 : 0.5,
                  transition: 'all 0.2s',
                }}>
                  <div style={{ fontSize: '2rem', marginBottom: 8 }}>{info.emoji}</div>
                  <div style={{ fontWeight: 700, fontSize: '14px', color: earned ? 'var(--text)' : 'var(--text2)' }}>
                    {badge?.badge_label || (type === 'logging_7' ? '7-Day Logger' : '3-Month Budget Master')}
                  </div>
                  <div style={{ fontSize: '12px', color: 'var(--text3)', marginTop: 4 }}>{info.desc}</div>
                  {earned && badge ? (
                    <div style={{ fontSize: '11px', color: 'var(--green)', marginTop: 8 }}>
                      ✓ Earned {new Date(badge.earned_at).toLocaleDateString('en-ZA')}
                    </div>
                  ) : (
                    <div style={{ fontSize: '11px', color: 'var(--text3)', marginTop: 8 }}>Not yet earned</div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ── Spending Alerts ───────────────────────────────────────────────── */}
      <div className="card">
        <h3 style={{ marginBottom: 6 }}>Spending Alerts</h3>
        <p style={{ fontSize: '13px', marginBottom: 20 }}>
          Get notified on the dashboard when you approach your budget limits
        </p>

        {loading ? <div className="spinner" /> : (
          <>
            {alerts.length > 0 ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 20 }}>
                {alerts.map(a => (
                  <div key={a.id} style={{
                    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                    padding: '12px 16px', background: 'var(--surface2)',
                    borderRadius: 'var(--radius)', border: '1px solid var(--border)',
                  }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                      <div style={{
                        width: 8, height: 8, borderRadius: '50%',
                        background: a.active ? 'var(--green)' : 'var(--text3)',
                        flexShrink: 0,
                      }} />
                      <div>
                        <span style={{ fontWeight: 600, fontSize: '14px' }}>
                          {a.category || 'Total Budget'}
                        </span>
                        <span style={{ fontSize: '13px', color: 'var(--text3)', marginLeft: 8 }}>
                          alert at {a.threshold_pct}%
                        </span>
                      </div>
                    </div>
                    <button className="btn btn-danger btn-sm" onClick={() => deleteAlert(a.id)}>
                      Remove
                    </button>
                  </div>
                ))}
              </div>
            ) : (
              <p style={{ fontSize: '13px', color: 'var(--text3)', marginBottom: 20 }}>
                No alerts configured yet.
              </p>
            )}

            {/* Add alert form */}
            <form onSubmit={addAlert} style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'flex-end', paddingTop: 16, borderTop: '1px solid var(--border)' }}>
              <div className="form-group" style={{ flex: '1 1 140px' }}>
                <label className="form-label">Category</label>
                <select className="form-select" value={alertForm.category}
                  onChange={e => setAlertForm(f => ({ ...f, category: e.target.value }))}>
                  <option value="">Total Budget</option>
                  {CATEGORIES.map(c => <option key={c}>{c}</option>)}
                </select>
              </div>
              <div className="form-group" style={{ flex: '1 1 120px' }}>
                <label className="form-label">Alert at (%)</label>
                <input className="form-input" type="number" min="1" max="100"
                  value={alertForm.threshold_pct}
                  onChange={e => setAlertForm(f => ({ ...f, threshold_pct: parseFloat(e.target.value) }))} />
              </div>
              <button type="submit" className="btn btn-primary" style={{ marginBottom: 1 }}>
                Add Alert
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
