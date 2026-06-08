// pages/AdminUsers.jsx
import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import api from '../utils/api';
import toast from 'react-hot-toast';

const defaultForm = { username:'', email:'', password:'', role:'user' };

export default function AdminUsers() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [users, setUsers]     = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm]       = useState(defaultForm);
  const [submitting, setSub]  = useState(false);
  const [errors, setErrors]   = useState([]);

  useEffect(() => {
    if (user?.role !== 'admin') { navigate('/'); return; }
    load();
  }, [user]);

  const load = async () => {
    setLoading(true);
    try { const { data } = await api.get('/auth/users'); setUsers(data.users); }
    catch (err) { toast.error(err.message); }
    finally { setLoading(false); }
  };

  const handleCreate = async (e) => {
    e.preventDefault(); setSub(true); setErrors([]);
    try {
      await api.post('/auth/users', form);
      toast.success(`User "${form.username}" created`);
      setShowForm(false); setForm(defaultForm); load();
    } catch (err) {
      const msg = err.message;
      if (msg.includes('[')) { try { setErrors(JSON.parse(msg)); } catch { toast.error(msg); } }
      else toast.error(msg);
    } finally { setSub(false); }
  };

  const handleDelete = async (id, uname) => {
    if (id === user.id) { toast.error("Can't delete yourself"); return; }
    if (!confirm(`Delete user "${uname}"? All their data will be removed.`)) return;
    try { await api.delete(`/auth/users/${id}`); toast.success('User deleted'); load(); }
    catch (err) { toast.error(err.message); }
  };

  return (
    <div className="fade-up" style={{ display:'flex', flexDirection:'column', gap:24 }}>
      <div style={{ display:'flex', alignItems:'flex-start', justifyContent:'space-between', flexWrap:'wrap', gap:12 }}>
        <div>
          <h1 style={{ fontSize:'2rem' }}>User Management</h1>
          <p style={{ marginTop:4 }}>Admin panel — create and manage users</p>
        </div>
        <button className="btn btn-primary" onClick={() => { setShowForm(true); setErrors([]); }}>+ Create User</button>
      </div>

      <div className="card" style={{ padding:0, overflow:'hidden' }}>
        {loading ? (
          <div style={{ display:'flex', justifyContent:'center', padding:48 }}><div className="spinner"/></div>
        ) : (
          <table className="data-table">
            <thead><tr>
              <th>ID</th><th>Username</th><th>Email</th><th>Role</th><th>Joined</th><th></th>
            </tr></thead>
            <tbody>
              {users.map(u => (
                <tr key={u.id}>
                  <td style={{ color:'var(--text3)', fontFamily:'monospace', fontSize:'12px' }}>#{u.id}</td>
                  <td style={{ fontWeight:600 }}>{u.username} {u.id === user.id && <span style={{ fontSize:'11px', color:'var(--accent2)' }}>(you)</span>}</td>
                  <td style={{ color:'var(--text2)' }}>{u.email}</td>
                  <td>
                    <span style={{ fontSize:'12px', padding:'2px 10px', borderRadius:999,
                      background: u.role === 'admin' ? 'rgba(245,166,35,0.15)' : 'rgba(124,106,247,0.15)',
                      color: u.role === 'admin' ? 'var(--amber)' : 'var(--accent2)', fontWeight:600 }}>
                      {u.role}
                    </span>
                  </td>
                  <td style={{ color:'var(--text3)', fontSize:'13px' }}>{new Date(u.created_at).toLocaleDateString()}</td>
                  <td>
                    <button className="btn btn-danger btn-sm" onClick={() => handleDelete(u.id, u.username)} disabled={u.id === user.id}>Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {showForm && (
        <div style={{ position:'fixed', inset:0, background:'rgba(0,0,0,0.7)', zIndex:200, display:'flex', alignItems:'center', justifyContent:'center', padding:16 }}
          onClick={e => { if (e.target === e.currentTarget) setShowForm(false); }}>
          <div className="card fade-up" style={{ width:'100%', maxWidth:440 }}>
            <h3 style={{ marginBottom:20 }}>Create User</h3>
            <form onSubmit={handleCreate} style={{ display:'flex', flexDirection:'column', gap:16 }}>
              <div className="form-group">
                <label className="form-label">Username</label>
                <input className="form-input" type="text" placeholder="3-30 chars, alphanumeric + underscore"
                  value={form.username} onChange={e => setForm(f => ({ ...f, username: e.target.value }))} required />
              </div>
              <div className="form-group">
                <label className="form-label">Email</label>
                <input className="form-input" type="email" placeholder="user@example.com"
                  value={form.email} onChange={e => setForm(f => ({ ...f, email: e.target.value }))} required />
              </div>
              <div className="form-group">
                <label className="form-label">Password</label>
                <input className="form-input" type="password" placeholder="Min 8 chars, upper + lower + digit + special"
                  value={form.password} onChange={e => setForm(f => ({ ...f, password: e.target.value }))} required />
              </div>
              <div className="form-group">
                <label className="form-label">Role</label>
                <select className="form-select" value={form.role} onChange={e => setForm(f => ({ ...f, role: e.target.value }))}>
                  <option value="user">User</option>
                  <option value="admin">Admin</option>
                </select>
              </div>

              {errors.length > 0 && (
                <div style={{ background:'rgba(255,77,106,0.1)', border:'1px solid rgba(255,77,106,0.3)', borderRadius:8, padding:12 }}>
                  {errors.map((e,i) => <div key={i} style={{ fontSize:'13px', color:'var(--red)' }}>• {e.msg}</div>)}
                </div>
              )}

              <div style={{ display:'flex', gap:10, justifyContent:'flex-end' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setShowForm(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? <span className="spinner" style={{ width:16, height:16 }}/> : 'Create User'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
