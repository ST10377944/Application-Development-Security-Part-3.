// pages/Login.jsx
import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ username:'', password:'' });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await login(form.username, form.password);
      toast.success('Welcome back!');
      navigate('/');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      minHeight:'100vh', display:'flex', alignItems:'center', justifyContent:'center',
      background:'var(--bg)', padding:16,
      backgroundImage:'radial-gradient(ellipse 60% 40% at 50% 0%, rgba(124,106,247,0.12) 0%, transparent 70%)',
    }}>
      <div style={{ width:'100%', maxWidth:420 }} className="fade-up">
        {/* Logo */}
        <div style={{ textAlign:'center', marginBottom:40 }}>
          <h1 style={{ fontSize:'2.2rem', marginBottom:8 }}>
            <span style={{ color:'var(--accent)' }}>Spend</span>Smart
          </h1>
          <p style={{ color:'var(--text3)', fontSize:'14px' }}>Sign in to your finance dashboard</p>
        </div>

        <div className="card" style={{ padding:32 }}>
          <form onSubmit={handleSubmit} style={{ display:'flex', flexDirection:'column', gap:20 }}>
            <div className="form-group">
              <label className="form-label">Username</label>
              <input className="form-input" type="text" placeholder="Enter your username"
                value={form.username} onChange={e => setForm(f => ({ ...f, username: e.target.value }))}
                autoComplete="username" required />
            </div>

            <div className="form-group">
              <label className="form-label">Password</label>
              <input className="form-input" type="password" placeholder="Enter your password"
                value={form.password} onChange={e => setForm(f => ({ ...f, password: e.target.value }))}
                autoComplete="current-password" required />
            </div>

            <button className="btn btn-primary" type="submit" disabled={loading} style={{ justifyContent:'center', marginTop:4 }}>
              {loading ? <span className="spinner" style={{ width:18,height:18 }} /> : 'Sign In'}
            </button>
          </form>

          <div style={{ marginTop:24, padding:'16px', background:'var(--surface2)', borderRadius:'var(--radius)', border:'1px solid var(--border)' }}>
            <p style={{ fontSize:'12px', color:'var(--text3)', marginBottom:8, fontWeight:600, textTransform:'uppercase', letterSpacing:'0.06em' }}>Demo Credentials</p>
            <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:8, fontSize:'13px' }}>
              <div>
                <div style={{ color:'var(--amber)', fontWeight:600 }}>Admin</div>
                <div style={{ color:'var(--text2)' }}>admin / Admin@123!</div>
              </div>
              <div>
                <div style={{ color:'var(--accent2)', fontWeight:600 }}>User</div>
                <div style={{ color:'var(--text2)' }}>johndoe / User@123!</div>
              </div>
            </div>
          </div>

          <p style={{ textAlign:'center', marginTop:20, fontSize:'12px', color:'var(--text3)' }}>
            Account creation restricted to administrators only
          </p>
        </div>
      </div>
    </div>
  );
}
