// pages/Budgets.jsx
import { useState, useEffect } from 'react';
import api from '../utils/api';
import { formatCurrency, currentMonth, CATEGORIES, pct, progressColor } from '../utils/format';
import toast from 'react-hot-toast';

export default function Budgets() {
  const [month,  setMonth]  = useState(currentMonth());
  const [data,   setData]   = useState(null);
  const [loading,setLoading]= useState(false);
  const [totalForm, setTotalForm] = useState('');
  const [catForms,  setCatForms]  = useState({});
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const { data: d } = await api.get(`/budgets/${month}`);
      setData(d);
      setTotalForm(d.budget?.total_limit?.toString() || '');
      const cf = {};
      CATEGORIES.forEach(cat => {
        const found = d.categories.find(c => c.category === cat);
        cf[cat] = found?.limit_amount?.toString() || '';
      });
      setCatForms(cf);
    } catch (err) { toast.error(err.message); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, [month]);

  const saveTotal = async () => {
    if (!totalForm || isNaN(totalForm)) { toast.error('Enter a valid amount'); return; }
    setSaving(true);
    try {
      await api.put('/budgets', { month, total_limit: parseFloat(totalForm) });
      toast.success('Budget saved');
      load();
    } catch (err) { toast.error(err.message); }
    finally { setSaving(false); }
  };

  const saveCat = async (cat) => {
    const val = catForms[cat];
    if (!val || isNaN(val)) { toast.error('Enter a valid amount'); return; }
    try {
      await api.put('/budgets/category', { month, category: cat, limit_amount: parseFloat(val) });
      toast.success(`${cat} budget saved`);
      load();
    } catch (err) { toast.error(err.message); }
  };

  const deleteCat = async (cat) => {
    if (!confirm(`Remove ${cat} budget limit?`)) return;
    try {
      await api.delete(`/budgets/category/${month}/${cat}`);
      toast.success('Removed');
      load();
    } catch (err) { toast.error(err.message); }
  };

  return (
    <div className="fade-up" style={{ display:'flex', flexDirection:'column', gap:28 }}>
      <div>
        <h1 style={{ fontSize:'2rem' }}>Budgets</h1>
        <p style={{ marginTop:4 }}>Set monthly spending limits</p>
      </div>

      {/* Month selector */}
      <div className="card" style={{ padding:'16px 20px' }}>
        <div className="form-group" style={{ maxWidth:200 }}>
          <label className="form-label">Budget Month</label>
          <input className="form-input" type="month" value={month} onChange={e => setMonth(e.target.value)} />
        </div>
      </div>

      {loading ? (
        <div style={{ display:'flex', justifyContent:'center', padding:60 }}><div className="spinner"/></div>
      ) : (
        <>
          {/* Total Budget */}
          <div className="card">
            <h3 style={{ marginBottom:4 }}>Total Monthly Budget</h3>
            <p style={{ fontSize:'13px', marginBottom:20 }}>Your overall spending cap for {month}</p>

            {data?.budget && (
              <div style={{ marginBottom:20 }}>
                <div style={{ display:'flex', justifyContent:'space-between', marginBottom:8 }}>
                  <span style={{ color:'var(--text2)', fontSize:'14px' }}>Spent: {formatCurrency(data.totalSpent)}</span>
                  <span style={{ color:'var(--text2)', fontSize:'14px' }}>Limit: {formatCurrency(data.budget.total_limit)}</span>
                </div>
                <div className="progress-bar" style={{ height:12 }}>
                  <div className="progress-fill" style={{ width:`${pct(data.totalSpent, data.budget.total_limit)}%`, background: progressColor(pct(data.totalSpent, data.budget.total_limit)) }} />
                </div>
              </div>
            )}

            <div style={{ display:'flex', gap:12, alignItems:'center', maxWidth:400 }}>
              <input className="form-input" type="number" min="0" step="0.01" placeholder="e.g. 5000"
                value={totalForm} onChange={e => setTotalForm(e.target.value)} />
              <button className="btn btn-primary" onClick={saveTotal} disabled={saving} style={{ flexShrink:0 }}>
                {saving ? <span className="spinner" style={{ width:16,height:16 }}/> : 'Save'}
              </button>
            </div>
          </div>

          {/* Category Budgets */}
          <div>
            <h3 style={{ marginBottom:16 }}>Per-Category Limits</h3>
            <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fill,minmax(300px,1fr))', gap:14 }}>
              {CATEGORIES.map(cat => {
                const cb    = data?.categories.find(c => c.category === cat);
                const spent = data?.spent.find(s => s.category === cat)?.total || 0;
                const p     = cb ? pct(spent, cb.limit_amount) : 0;
                const over  = cb && spent > cb.limit_amount;
                return (
                  <div key={cat} className={`card${over ? ' over-budget' : ''}`} style={{ padding:'18px 20px' }}>
                    <div style={{ display:'flex', justifyContent:'space-between', marginBottom:12, alignItems:'center' }}>
                      <h4>{cat}</h4>
                      {over && <span style={{ fontSize:'11px', color:'var(--red)', fontWeight:700, padding:'2px 8px', background:'rgba(255,77,106,0.15)', borderRadius:4 }}>OVER</span>}
                    </div>

                    {cb && (
                      <div style={{ marginBottom:14 }}>
                        <div style={{ display:'flex', justifyContent:'space-between', fontSize:'12px', color:'var(--text3)', marginBottom:6 }}>
                          <span>{formatCurrency(spent)} spent</span>
                          <span>{formatCurrency(cb.limit_amount)} limit</span>
                        </div>
                        <div className="progress-bar">
                          <div className="progress-fill" style={{ width:`${p}%`, background: progressColor(p) }} />
                        </div>
                      </div>
                    )}

                    <div style={{ display:'flex', gap:8 }}>
                      <input className="form-input" type="number" min="0" step="0.01" placeholder="Limit amount"
                        value={catForms[cat] || ''} onChange={e => setCatForms(f => ({ ...f, [cat]: e.target.value }))}
                        style={{ flex:1 }} />
                      <button className="btn btn-primary btn-sm" onClick={() => saveCat(cat)}>Set</button>
                      {cb && <button className="btn btn-danger btn-sm" onClick={() => deleteCat(cat)}>✕</button>}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
