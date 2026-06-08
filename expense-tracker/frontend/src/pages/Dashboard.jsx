// pages/Dashboard.jsx
import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../utils/api';
import { formatCurrency, currentMonth, pct, progressColor, CAT_COLORS, todayISO, monthStart } from '../utils/format';
import toast from 'react-hot-toast';

export default function Dashboard() {
  const [budget, setBudget]   = useState(null);
  const [badges, setBadges]   = useState([]);
  const [alerts, setAlerts]   = useState([]);
  const [recent, setRecent]   = useState([]);
  const [loading, setLoading] = useState(true);

  const month = currentMonth();

  useEffect(() => {
    const load = async () => {
      try {
        const [bud, bdg, alr, exp] = await Promise.all([
          api.get(`/budgets/${month}`),
          api.get('/badges'),
          api.get('/badges/alerts'),
          api.get(`/expenses?from=${monthStart(month+'-01')}&to=${todayISO()}`),
        ]);
        setBudget(bud.data);
        setBadges(bdg.data.badges);
        setAlerts(alr.data.alerts);
        setRecent(exp.data.expenses.slice(0, 8));
      } catch (err) {
        toast.error(err.message);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [month]);

  if (loading) return <div style={{ display:'flex',justifyContent:'center',paddingTop:80 }}><div className="spinner" /></div>;

  const { budget: totalBudget, categories = [], spent = [], totalSpent = 0 } = budget || {};
  const totalLimit  = totalBudget?.total_limit || 0;
  const totalPct    = pct(totalSpent, totalLimit);

  // Build category progress
  const catProgress = categories.map(cb => {
    const s = spent.find(s => s.category === cb.category);
    const spentAmt = s?.total || 0;
    const p = pct(spentAmt, cb.limit_amount);
    return { ...cb, spent: spentAmt, pct: p, over: spentAmt > cb.limit_amount };
  });

  return (
    <div className="fade-up" style={{ display:'flex', flexDirection:'column', gap:28 }}>
      {/* Header */}
      <div style={{ display:'flex', alignItems:'flex-start', justifyContent:'space-between', flexWrap:'wrap', gap:12 }}>
        <div>
          <h1 style={{ fontSize:'2rem' }}>Dashboard</h1>
          <p style={{ marginTop:4 }}>{new Date().toLocaleDateString('en-ZA',{ weekday:'long',year:'numeric',month:'long',day:'numeric' })}</p>
        </div>
        <Link to="/expenses" className="btn btn-primary">+ Add Expense</Link>
      </div>

      {/* Alerts */}
      {alerts.length > 0 && (
        <div style={{ display:'flex', flexDirection:'column', gap:8 }}>
          {alerts.map(a => (
            <div key={a.id} style={{ padding:'12px 16px', background:'rgba(245,166,35,0.1)', border:'1px solid rgba(245,166,35,0.3)', borderRadius:'var(--radius)', display:'flex', alignItems:'center', gap:10 }}>
              <span>⚠️</span>
              <span style={{ fontSize:'14px', color:'var(--amber)' }}>{a.message}</span>
            </div>
          ))}
        </div>
      )}

      {/* Budget Overview */}
      <div className="card">
        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:16, flexWrap:'wrap', gap:12 }}>
          <div>
            <h3>Monthly Budget</h3>
            <p style={{ fontSize:'13px', marginTop:2 }}>{month}</p>
          </div>
          <div style={{ textAlign:'right' }}>
            <div style={{ fontFamily:'var(--font-head)', fontWeight:800, fontSize:'1.8rem', color: totalPct >= 100 ? 'var(--red)' : 'var(--text)' }}>
              {formatCurrency(totalSpent)}
            </div>
            <div style={{ fontSize:'13px', color:'var(--text3)' }}>of {formatCurrency(totalLimit)}</div>
          </div>
        </div>
        <div className="progress-bar" style={{ height:12 }}>
          <div className="progress-fill" style={{ width:`${totalPct}%`, background: progressColor(totalPct) }} />
        </div>
        <div style={{ display:'flex', justifyContent:'space-between', marginTop:8 }}>
          <span style={{ fontSize:'13px', color:'var(--text3)' }}>{totalPct.toFixed(1)}% used</span>
          <span style={{ fontSize:'13px', color: totalSpent > totalLimit ? 'var(--red)' : 'var(--green)' }}>
            {totalSpent > totalLimit ? `Over by ${formatCurrency(totalSpent - totalLimit)}` : `${formatCurrency(totalLimit - totalSpent)} remaining`}
          </span>
        </div>
      </div>

      {/* Category Progress */}
      {catProgress.length > 0 && (
        <div>
          <h3 style={{ marginBottom:16 }}>Category Budgets</h3>
          <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(280px,1fr))', gap:14 }}>
            {catProgress.map(cp => (
              <div key={cp.category} className={`card${cp.over ? ' over-budget' : ''}`} style={{ padding:'18px 20px' }}>
                <div style={{ display:'flex', justifyContent:'space-between', marginBottom:10 }}>
                  <div style={{ display:'flex', alignItems:'center', gap:8 }}>
                    <div className="cat-dot" style={{ background: CAT_COLORS[cp.category] }} />
                    <span style={{ fontWeight:600, fontSize:'14px' }}>{cp.category}</span>
                    {cp.over && <span style={{ fontSize:'11px', color:'var(--red)', fontWeight:600 }}>OVER</span>}
                  </div>
                  <span style={{ fontSize:'13px', color:'var(--text2)', fontWeight:600 }}>
                    {formatCurrency(cp.spent)} / {formatCurrency(cp.limit_amount)}
                  </span>
                </div>
                <div className="progress-bar">
                  <div className="progress-fill" style={{ width:`${cp.pct}%`, background: progressColor(cp.pct) }} />
                </div>
                <div style={{ marginTop:6, fontSize:'12px', color:'var(--text3)', textAlign:'right' }}>
                  {cp.pct.toFixed(0)}% used
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Badges */}
      {badges.length > 0 && (
        <div>
          <h3 style={{ marginBottom:12 }}>Achievements</h3>
          <div style={{ display:'flex', flexWrap:'wrap', gap:10 }}>
            {badges.map(b => (
              <div key={b.id} className="badge-chip">
                {b.badge_label}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Recent Expenses */}
      <div>
        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:14 }}>
          <h3>Recent Expenses</h3>
          <Link to="/expenses" style={{ fontSize:'13px', color:'var(--accent2)' }}>View all →</Link>
        </div>
        <div className="card" style={{ padding:0, overflow:'hidden' }}>
          {recent.length === 0 ? (
            <div style={{ padding:32, textAlign:'center', color:'var(--text3)' }}>No expenses this month yet.</div>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Description</th>
                  <th>Category</th>
                  <th>Date</th>
                  <th style={{ textAlign:'right' }}>Amount</th>
                </tr>
              </thead>
              <tbody>
                {recent.map(e => (
                  <tr key={e.id}>
                    <td style={{ color:'var(--text)' }}>{e.description || '—'}</td>
                    <td><span className={`cat-chip cat-${e.category}`}>{e.category}</span></td>
                    <td style={{ color:'var(--text2)', fontSize:'13px' }}>{e.date}</td>
                    <td style={{ textAlign:'right', fontWeight:600, fontFamily:'var(--font-head)' }}>{formatCurrency(e.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {!totalBudget && (
        <div style={{ padding:'20px 24px', background:'rgba(124,106,247,0.08)', border:'1px dashed rgba(124,106,247,0.35)', borderRadius:'var(--radius-lg)', textAlign:'center' }}>
          <p style={{ color:'var(--accent2)', marginBottom:12 }}>No budget set for this month yet.</p>
          <Link to="/budgets" className="btn btn-primary btn-sm">Set Budget →</Link>
        </div>
      )}
    </div>
  );
}
